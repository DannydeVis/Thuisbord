-- Thuisbord: alles staat in een eigen, afgesloten schema. Van buiten is alleen
-- de functie public.thuisbord te gebruiken, en die vraagt om een geheime code.
create schema if not exists thuisbord;
revoke all on schema thuisbord from public;

create table thuisbord.stand (
  id boolean primary key default true check (id),
  versie bigint not null default 1
);
insert into thuisbord.stand default values;

create table thuisbord.sleutel (
  hash text primary key,
  rol text not null check (rol in ('bord', 'ouder')),
  naam text not null,
  gezien timestamptz
);

create table thuisbord.kind (
  id smallint generated always as identity primary key,
  naam text not null check (char_length(naam) between 1 and 12),
  kleur text not null check (kleur in ('blauw', 'roze')),
  geboren date,
  volgorde smallint not null default 0,
  betaald_tot date not null
);

create table thuisbord.zakgeld (
  kind_id smallint not null references thuisbord.kind on delete cascade,
  vanaf date not null,
  cent integer not null check (cent between 0 and 5000),
  primary key (kind_id, vanaf)
);

-- Elke keer dat er zakgeld is gegeven. "van" is hoe ver er daarvoor betaald was, zodat het terug te zetten is.
create table thuisbord.uitbetaald (
  id bigint generated always as identity primary key,
  dag date not null,
  van date not null,
  tot date not null,
  bedragen jsonb not null
);

create table thuisbord.klusje (
  id bigint generated always as identity primary key,
  naam text not null check (char_length(naam) between 1 and 40),
  plaat text not null check (plaat ~ '^[a-z]{2,20}$'),
  cent integer not null check (cent between 0 and 2000),
  kind_id smallint references thuisbord.kind on delete cascade,
  elke_week boolean not null default true,
  week date not null check (extract(isodow from week) = 1),
  weg_op timestamptz
);
create index klusje_kind_idx on thuisbord.klusje (kind_id);

create table thuisbord.klaar (
  klusje_id bigint not null references thuisbord.klusje on delete cascade,
  kind_id smallint not null references thuisbord.kind on delete cascade,
  week date not null check (extract(isodow from week) = 1),
  cent integer not null,
  op timestamptz not null default now(),
  primary key (klusje_id, kind_id, week)
);
create index klaar_kind_week_idx on thuisbord.klaar (kind_id, week);

create table thuisbord.eten (
  datum date primary key,
  tekst text not null check (char_length(tekst) between 1 and 40),
  plaat text not null check (plaat ~ '^[a-z]{2,20}$')
);

create table thuisbord.afspraak (
  id bigint generated always as identity primary key,
  naam text not null check (char_length(naam) between 1 and 24),
  plaat text not null check (plaat ~ '^[a-z]{2,20}$'),
  kind_id smallint references thuisbord.kind on delete cascade,
  datum date not null,
  elke_week boolean not null default false,
  tijd time,
  mee text check (char_length(mee) <= 30)
);
create index afspraak_kind_idx on thuisbord.afspraak (kind_id);

create table thuisbord.instelling (
  id boolean primary key default true check (id),
  lat numeric(5, 2) not null default 52.10,
  lon numeric(5, 2) not null default 5.18,
  ochtend_van time not null default '06:00',
  ochtend_tot time not null default '09:00',
  avond_van time not null default '19:30'
);
insert into thuisbord.instelling default values;

alter table thuisbord.stand enable row level security;
alter table thuisbord.sleutel enable row level security;
alter table thuisbord.kind enable row level security;
alter table thuisbord.zakgeld enable row level security;
alter table thuisbord.uitbetaald enable row level security;
alter table thuisbord.klusje enable row level security;
alter table thuisbord.klaar enable row level security;
alter table thuisbord.eten enable row level security;
alter table thuisbord.afspraak enable row level security;
alter table thuisbord.instelling enable row level security;

-- Bij elke wijziging gaat de versie omhoog, zodat bord en telefoons weten dat er iets nieuws is.
-- De "where" moet erbij: Supabase weigert van buitenaf een update zonder where.
create function thuisbord.nieuwe_versie() returns trigger
language plpgsql set search_path = '' as $$
begin
  update thuisbord.stand set versie = versie + 1 where id = true;
  return null;
end $$;

do $$
declare t text;
begin
  foreach t in array array['kind', 'zakgeld', 'klusje', 'klaar', 'eten', 'afspraak', 'instelling'] loop
    execute format('create trigger versie after insert or update or delete on thuisbord.%I for each statement execute function thuisbord.nieuwe_versie()', t);
  end loop;
end $$;

-- De instelling thuisbord.vandaag is alleen voor testen, van buiten is die niet te zetten.
create function thuisbord.vandaag() returns date
language sql stable set search_path = '' as $$
  select coalesce(nullif(current_setting('thuisbord.vandaag', true), '')::date, (now() at time zone 'Europe/Amsterdam')::date)
$$;

create function thuisbord.maandag(d date) returns date
language sql immutable set search_path = '' as $$ select date_trunc('week', d::timestamp)::date $$;

-- Op woensdag krijgen ze hun zakgeld. Een week loopt dus van donderdag tot en met woensdag
-- en heet naar de maandag die erin valt. De zakgelddag van een week is die maandag + 2.
create function thuisbord.week_van(d date) returns date
language sql immutable set search_path = '' as $$ select thuisbord.maandag(d + 4) $$;

create function thuisbord.basis(p_kind smallint, p_dag date) returns integer
language sql stable set search_path = '' as $$
  select coalesce((select z.cent from thuisbord.zakgeld z where z.kind_id = p_kind and z.vanaf <= p_dag order by z.vanaf desc limit 1), 0)
$$;

-- De week waarin klusjes nu tellen. Is het zakgeld vandaag gegeven, dan is de nieuwe week al begonnen.
create function thuisbord.deze_week() returns date
language sql stable set search_path = '' as $$
  select thuisbord.week_van(thuisbord.vandaag()
    + case when (select min(k.betaald_tot) from thuisbord.kind k) >= thuisbord.vandaag() then 1 else 0 end)
$$;

-- Nog te goed uit eerdere weken: alles na betaald_tot en voor deze week, zakgeld plus klusjes.
create function thuisbord.te_betalen(p_kind smallint) returns integer
language sql stable set search_path = '' as $$
  select coalesce(sum(thuisbord.basis(k.id, (w.dag + interval '2 days')::date)
    + coalesce((select sum(g.cent) from thuisbord.klaar g where g.kind_id = k.id and g.week = w.dag::date), 0)), 0)::integer
  from thuisbord.kind k
  cross join lateral generate_series((thuisbord.week_van(k.betaald_tot) + 7)::timestamp, (thuisbord.deze_week() - 7)::timestamp, interval '7 days') as w(dag)
  where k.id = p_kind
$$;

create function thuisbord.versie() returns text
language sql stable set search_path = '' as $$
  select s.versie || '-' || thuisbord.vandaag() from thuisbord.stand s
$$;

create function thuisbord.staat(p_rol text) returns jsonb
language sql stable set search_path = '' as $$
  with d as (select thuisbord.vandaag() as dag, thuisbord.deze_week() as week)
  select jsonb_build_object(
    'versie', thuisbord.versie(),
    'rol', p_rol,
    'vandaag', d.dag,
    'week', d.week,
    'kinderen', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', k.id, 'naam', k.naam, 'kleur', k.kleur, 'geboren', k.geboren,
        'basis', thuisbord.basis(k.id, d.dag),
        'extra', (select coalesce(sum(g.cent), 0) from thuisbord.klaar g where g.kind_id = k.id and g.week = d.week),
        'open', thuisbord.te_betalen(k.id))
        order by k.volgorde, k.id), '[]'::jsonb) from thuisbord.kind k),
    'klusjes', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', c.id, 'naam', c.naam, 'plaat', c.plaat, 'cent', c.cent, 'kind', c.kind_id, 'elke_week', c.elke_week,
        'klaar', (select coalesce(jsonb_agg(g.kind_id order by g.kind_id), '[]'::jsonb) from thuisbord.klaar g where g.klusje_id = c.id and g.week = d.week))
        order by c.id), '[]'::jsonb) from thuisbord.klusje c
        where c.weg_op is null and c.week <= d.week and (c.elke_week or c.week = d.week)),
    'eten', (select coalesce(jsonb_object_agg(e.datum, jsonb_build_object('tekst', e.tekst, 'plaat', e.plaat)), '{}'::jsonb)
        from thuisbord.eten e where e.datum between d.dag and d.dag + 7),
    'afspraken', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', a.id, 'naam', a.naam, 'plaat', a.plaat, 'kind', a.kind_id, 'datum', a.datum, 'elke_week', a.elke_week,
        'tijd', to_char(a.tijd, 'HH24:MI'), 'mee', a.mee) order by a.datum, a.tijd nulls first, a.id), '[]'::jsonb)
        from thuisbord.afspraak a where a.elke_week or a.datum >= d.dag),
    'tijden', (select jsonb_build_object('ochtend_van', to_char(i.ochtend_van, 'HH24:MI'), 'ochtend_tot', to_char(i.ochtend_tot, 'HH24:MI'), 'avond_van', to_char(i.avond_van, 'HH24:MI')) from thuisbord.instelling i),
    'plek', (select jsonb_build_object('lat', i.lat, 'lon', i.lon) from thuisbord.instelling i),
    'gegeven', case when p_rol = 'ouder' then (select jsonb_build_object('dag', u.dag, 'bedragen', u.bedragen)
        from thuisbord.uitbetaald u where u.dag >= d.dag - 1 order by u.id desc limit 1) end,
    'gezien', case when p_rol = 'ouder' then (select max(s.gezien) from thuisbord.sleutel s where s.rol = 'bord') end
  ) from d
$$;

create function thuisbord.klusje_zetten(p jsonb) returns bigint
language plpgsql set search_path = '' as $$
declare
  v_id bigint := (p ->> 'id')::bigint;
  v_naam text := left(btrim(coalesce(p ->> 'naam', '')), 40);
  v_cent integer := least(greatest(coalesce((p ->> 'cent')::integer, 0), 0), 2000);
  v_plaat text := coalesce(substring(p ->> 'plaat' from '^[a-z]{2,20}$'), 'bezem');
  v_week date := thuisbord.deze_week();
begin
  if v_naam = '' then raise sqlstate 'PT400' using message = 'Vul in wat ze moeten doen.'; end if;
  if v_id is null then
    insert into thuisbord.klusje (naam, plaat, cent, kind_id, elke_week, week)
    values (v_naam, v_plaat, v_cent, (p ->> 'kind')::smallint, coalesce((p ->> 'elke_week')::boolean, true), v_week)
    returning id into v_id;
  else
    update thuisbord.klusje set naam = v_naam, plaat = v_plaat, cent = v_cent, kind_id = (p ->> 'kind')::smallint,
      elke_week = coalesce((p ->> 'elke_week')::boolean, true),
      week = case when coalesce((p ->> 'elke_week')::boolean, true) then week else v_week end
    where id = v_id and weg_op is null;
    if not found then raise sqlstate 'PT404' using message = 'Dit klusje staat niet meer op het bord.'; end if;
    update thuisbord.klaar set cent = v_cent where klusje_id = v_id and week = v_week and cent <> v_cent;
  end if;
  return v_id;
end $$;

create function thuisbord.klusje_weg(p_id bigint) returns void
language sql set search_path = '' as $$
  update thuisbord.klusje set weg_op = now() where id = p_id and weg_op is null
$$;

create function thuisbord.klaar_zetten(p_klusje bigint, p_kind smallint, p_aan boolean) returns void
language plpgsql set search_path = '' as $$
declare v_week date := thuisbord.deze_week();
begin
  if p_aan then
    insert into thuisbord.klaar (klusje_id, kind_id, week, cent)
    select c.id, k.id, v_week, c.cent from thuisbord.klusje c join thuisbord.kind k on k.id = p_kind
    where c.id = p_klusje and c.weg_op is null and c.week <= v_week and (c.elke_week or c.week = v_week)
      and (c.kind_id is null or c.kind_id = p_kind)
    on conflict do nothing;
  else
    delete from thuisbord.klaar where klusje_id = p_klusje and kind_id = p_kind and week = v_week;
  end if;
end $$;

create function thuisbord.eten_zetten(p_datum date, p_tekst text, p_plaat text) returns void
language plpgsql set search_path = '' as $$
declare v_tekst text := left(btrim(coalesce(p_tekst, '')), 40);
begin
  if v_tekst = '' then
    delete from thuisbord.eten where datum = p_datum;
  else
    insert into thuisbord.eten (datum, tekst, plaat)
    values (p_datum, v_tekst, coalesce(substring(p_plaat from '^[a-z]{2,20}$'), 'bord'))
    on conflict (datum) do update set tekst = excluded.tekst, plaat = excluded.plaat;
  end if;
end $$;

create function thuisbord.afspraak_zetten(p jsonb) returns bigint
language plpgsql set search_path = '' as $$
declare
  v_id bigint := (p ->> 'id')::bigint;
  v_naam text := left(btrim(coalesce(p ->> 'naam', '')), 24);
  v_plaat text := coalesce(substring(p ->> 'plaat' from '^[a-z]{2,20}$'), 'ster');
  v_mee text := nullif(left(btrim(coalesce(p ->> 'mee', '')), 30), '');
  v_tijd time := nullif(p ->> 'tijd', '')::time;
  v_datum date := coalesce(nullif(p ->> 'datum', '')::date, thuisbord.vandaag());
begin
  if v_naam = '' then raise sqlstate 'PT400' using message = 'Vul in wat er is.'; end if;
  if v_id is null then
    insert into thuisbord.afspraak (naam, plaat, kind_id, datum, elke_week, tijd, mee)
    values (v_naam, v_plaat, (p ->> 'kind')::smallint, v_datum, coalesce((p ->> 'elke_week')::boolean, false), v_tijd, v_mee)
    returning id into v_id;
  else
    update thuisbord.afspraak set naam = v_naam, plaat = v_plaat, kind_id = (p ->> 'kind')::smallint, datum = v_datum,
      elke_week = coalesce((p ->> 'elke_week')::boolean, false), tijd = v_tijd, mee = v_mee where id = v_id;
    if not found then raise sqlstate 'PT404' using message = 'Deze afspraak staat er niet meer.'; end if;
  end if;
  return v_id;
end $$;

create function thuisbord.afspraak_weg(p_id bigint) returns void
language sql set search_path = '' as $$ delete from thuisbord.afspraak where id = p_id $$;

-- Het zakgeld is gegeven: op woensdag alles tot en met vandaag, op een andere dag wat er nog open stond.
create function thuisbord.betaald() returns void
language plpgsql set search_path = '' as $$
declare
  v_dag date := thuisbord.vandaag();
  v_tot date := thuisbord.week_van(v_dag - 6) + 2;
  v_week date := thuisbord.deze_week();
begin
  if not exists (select 1 from thuisbord.kind k where k.betaald_tot < v_tot) then return; end if;
  insert into thuisbord.uitbetaald (dag, van, tot, bedragen)
  select v_dag, min(k.betaald_tot), v_tot, jsonb_object_agg(k.id, thuisbord.te_betalen(k.id)
    + case when v_week + 2 = v_dag then thuisbord.basis(k.id, v_dag)
        + coalesce((select sum(g.cent) from thuisbord.klaar g where g.kind_id = k.id and g.week = v_week), 0) else 0 end)
  from thuisbord.kind k;
  update thuisbord.kind set betaald_tot = v_tot where betaald_tot < v_tot;
end $$;

create function thuisbord.betaald_terug() returns void
language plpgsql set search_path = '' as $$
declare v thuisbord.uitbetaald;
begin
  select * into v from thuisbord.uitbetaald where dag >= thuisbord.vandaag() - 1 order by id desc limit 1;
  if not found then raise sqlstate 'PT400' using message = 'Er is niks om terug te zetten.'; end if;
  update thuisbord.kind set betaald_tot = v.van where betaald_tot = v.tot;
  delete from thuisbord.uitbetaald where id = v.id;
end $$;

create function thuisbord.tijden_zetten(p jsonb) returns void
language plpgsql set search_path = '' as $$
declare a time := (p ->> 'ochtend_van')::time; b time := (p ->> 'ochtend_tot')::time; c time := (p ->> 'avond_van')::time;
begin
  if a is null or b is null or c is null or not (a < b and b < c) then
    raise sqlstate 'PT400' using message = 'De tijden kloppen niet: eerst de ochtend, dan de avond.';
  end if;
  update thuisbord.instelling set ochtend_van = a, ochtend_tot = b, avond_van = c where id = true;
end $$;

revoke all on all tables in schema thuisbord from public;
revoke all on all functions in schema thuisbord from public;

-- De enige deur naar buiten.
create function public.thuisbord(p_code text, p_doe text default 'lees', p_data jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_hash text := encode(sha256(convert_to(coalesce(p_code, ''), 'UTF8')), 'hex');
  v_rol text;
begin
  select s.rol into v_rol from thuisbord.sleutel s where s.hash = v_hash;
  if v_rol is null then raise sqlstate 'PT403' using message = 'Deze code klopt niet.'; end if;
  update thuisbord.sleutel set gezien = now() where hash = v_hash and (gezien is null or gezien < now() - interval '5 minutes');

  if p_doe = 'lees' then
    if p_data ->> 'versie' = thuisbord.versie() then return null; end if;
  elsif p_doe = 'klaar' then
    perform thuisbord.klaar_zetten((p_data ->> 'klusje')::bigint, (p_data ->> 'kind')::smallint, coalesce((p_data ->> 'aan')::boolean, true));
  elsif p_doe = 'betaald' then
    perform thuisbord.betaald();
  elsif v_rol <> 'ouder' then
    raise sqlstate 'PT403' using message = 'Dit kan alleen op de telefoon van papa of mama.';
  elsif p_doe = 'klusje' then
    perform thuisbord.klusje_zetten(p_data);
  elsif p_doe = 'klusje_weg' then
    perform thuisbord.klusje_weg((p_data ->> 'id')::bigint);
  elsif p_doe = 'eten' then
    perform thuisbord.eten_zetten(e.key::date, e.value ->> 'tekst', e.value ->> 'plaat') from jsonb_each(p_data) e;
  elsif p_doe = 'afspraak' then
    perform thuisbord.afspraak_zetten(p_data);
  elsif p_doe = 'afspraak_weg' then
    perform thuisbord.afspraak_weg((p_data ->> 'id')::bigint);
  elsif p_doe = 'betaald_terug' then
    perform thuisbord.betaald_terug();
  elsif p_doe = 'tijden' then
    perform thuisbord.tijden_zetten(p_data);
  else
    raise sqlstate 'PT400' using message = 'Dit kent het bord niet.';
  end if;
  return thuisbord.staat(v_rol);
end $$;

revoke all on function public.thuisbord(text, text, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.thuisbord(text, text, jsonb) to anon;
