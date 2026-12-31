-- Apps voor thuis (recepten en sport): alles staat in een eigen, afgesloten schema.
-- Van buiten is alleen de functie public.thuisapps te gebruiken, en die vraagt om een geheime code.
create schema if not exists thuisapps;
revoke all on schema thuisapps from public;

-- Een code hoort bij een persoon en opent alleen de apps die erbij staan.
create table thuisapps.sleutel (
  hash text primary key,
  wie text not null check (wie ~ '^[a-z]{2,20}$'),
  apps text[] not null,
  gezien timestamptz
);

-- Per app: hoe ver we zijn, welke stukken een telefoon zelf mag schrijven ("mag")
-- en welke stukken na 60 dagen niet meer meekomen bij het openen ("kort").
create table thuisapps.app (
  naam text primary key check (naam ~ '^[a-z]{2,20}$'),
  versie bigint not null default 1,
  mag text not null,
  kort text not null
);
insert into thuisapps.app (naam, mag, kort) values
  ('eten', '^(week/[0-9]{1,3}(/vink/[A-Za-z0-9_.-]{1,150})?|dag/[a-z]{2,20}-[0-9]{4}-[0-9]{2}-[0-9]{2})$', '^(week/[0-9]+/vink|dag)/'),
  ('sport', '^(log|check|meting)/[0-9]{4}-[0-9]{2}-[0-9]{2}(_[a-z0-9-]{1,40})?$', '^$');

-- Alles is een stuk met een pad, zoals inhoud/recept/chili of log/2027-01-01_benen.
-- Is data leeg, dan is het stuk weggehaald. Zo horen andere telefoons dat ook.
create table thuisapps.stuk (
  app text not null references thuisapps.app (naam),
  pad text not null check (char_length(pad) between 3 and 200),
  data jsonb,
  versie bigint not null,
  door text not null,
  op timestamptz not null default now(),
  primary key (app, pad)
);
create index stuk_versie_idx on thuisapps.stuk (app, versie);

alter table thuisapps.sleutel enable row level security;
alter table thuisapps.app enable row level security;
alter table thuisapps.stuk enable row level security;

-- Stukken schrijven of weghalen (null). De rij in "app" gaat eerst op slot, dus wijzigingen gaan
-- een voor een en een telefoon kan er nooit een missen.
create function thuisapps.zet(p_app text, p_stukken jsonb, p_door text default 'claude') returns bigint
language plpgsql set search_path = '' as $$
declare v bigint;
begin
  update thuisapps.app set versie = versie + 1 where naam = p_app returning versie into v;
  if v is null then raise sqlstate 'PT404' using message = 'Deze app is er niet.'; end if;
  insert into thuisapps.stuk (app, pad, data, versie, door)
  select p_app, e.key, nullif(e.value, 'null'::jsonb), v, p_door from jsonb_each(p_stukken) e
  on conflict (app, pad) do update
    set data = excluded.data, versie = excluded.versie, door = excluded.door, op = now()
    where thuisapps.stuk.data is distinct from excluded.data;
  return v;
end $$;

-- Wat er nieuw is sinds een versie. Niks nieuws geeft null. Bij 0 komt alles mee.
create function thuisapps.sinds(p_app text, p_sinds bigint) returns jsonb
language sql stable set search_path = '' as $$
  select case when p_sinds = a.versie then null else jsonb_build_object(
    'v', a.versie,
    'alles', b.alles,
    'stukken', (select coalesce(jsonb_object_agg(s.pad, s.data), '{}'::jsonb) from thuisapps.stuk s
      where s.app = a.naam and (
        (b.alles and s.data is not null and (s.pad !~ a.kort or s.op > now() - interval '60 days'))
        or (not b.alles and s.versie > p_sinds))))
  end
  from thuisapps.app a cross join lateral (select p_sinds < 1 or p_sinds > a.versie as alles) b
  where a.naam = p_app
$$;

revoke all on all tables in schema thuisapps from public;
revoke all on all functions in schema thuisapps from public;

-- De enige deur naar buiten.
create function public.thuisapps(p_code text, p_app text, p_doe text default 'lees', p_data jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_hash text := encode(sha256(convert_to(coalesce(p_code, ''), 'UTF8')), 'hex');
  v_wie text;
  v_apps text[];
  v_mag text;
  v jsonb;
begin
  select s.wie, s.apps into v_wie, v_apps from thuisapps.sleutel s where s.hash = v_hash;
  if v_wie is null then raise sqlstate 'PT403' using message = 'Deze code klopt niet.'; end if;
  if p_app is null or not p_app = any (v_apps) then raise sqlstate 'PT403' using message = 'Deze code is niet voor deze app.'; end if;
  update thuisapps.sleutel set gezien = now() where hash = v_hash and (gezien is null or gezien < now() - interval '5 minutes');

  if p_doe = 'zet' then
    v := p_data -> 'stukken';
    if v is null or jsonb_typeof(v) <> 'object' then raise sqlstate 'PT400' using message = 'Er is niks om te bewaren.'; end if;
    select a.mag into v_mag from thuisapps.app a where a.naam = p_app;
    if (select count(*) from jsonb_each(v)) > 200 or exists (
      select 1 from jsonb_each(v) e
      where e.key !~ v_mag or jsonb_typeof(e.value) not in ('object', 'null') or octet_length(e.value::text) > 6000
    ) then raise sqlstate 'PT400' using message = 'Dit mag je hier niet bewaren.'; end if;
    if v <> '{}'::jsonb then perform thuisapps.zet(p_app, v, v_wie); end if;
  elsif p_doe <> 'lees' then
    raise sqlstate 'PT400' using message = 'Dit kent de app niet.';
  end if;

  v := thuisapps.sinds(p_app, coalesce((p_data ->> 'sinds')::bigint, 0));
  return case when v is null then null else v || jsonb_build_object('wie', v_wie, 'apps', to_jsonb(v_apps)) end;
end $$;

revoke all on function public.thuisapps(text, text, text, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.thuisapps(text, text, text, jsonb) to anon;
