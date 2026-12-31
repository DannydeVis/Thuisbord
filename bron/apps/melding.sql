-- Meldingen: een telefoon op slot zet een app stil. Daarom stuurt de server de melding als je rust erop zit.
-- Alleen de server (Edge Function thuis-melding) mag bij public.thuismelding, en die geeft de code van de telefoon door.
create table thuisapps.meldsleutel (
  id boolean primary key default true check (id),
  openbaar text not null,
  geheim jsonb not null
);
create table thuisapps.toestel (
  endpoint text primary key check (char_length(endpoint) <= 600),
  wie text not null,
  p256dh text not null check (char_length(p256dh) <= 120),
  auth text not null check (char_length(auth) <= 60),
  op timestamptz not null default now()
);
create table thuisapps.rust (
  wie text primary key,
  id text not null,
  eind timestamptz not null,
  titel text not null,
  tekst text not null,
  adres text not null
);
alter table thuisapps.meldsleutel enable row level security;
alter table thuisapps.toestel enable row level security;
alter table thuisapps.rust enable row level security;

create function public.thuismelding(p_code text, p_doe text, p_data jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_wie text;
  r thuisapps.rust;
  v_over numeric;
begin
  -- Het sleutelpaar waarmee Apple weet dat de melding van ons komt. De server maakt het een keer zelf.
  if p_doe = 'sleutelpaar' then
    if p_data ? 'geheim' then
      insert into thuisapps.meldsleutel (openbaar, geheim) values (p_data ->> 'openbaar', p_data -> 'geheim') on conflict (id) do nothing;
    end if;
    return (select jsonb_build_object('openbaar', m.openbaar, 'geheim', m.geheim) from thuisapps.meldsleutel m);
  end if;

  select s.wie into v_wie from thuisapps.sleutel s
  where s.hash = encode(sha256(convert_to(coalesce(p_code, ''), 'UTF8')), 'hex') and 'sport' = any (s.apps);
  if v_wie is null then raise sqlstate 'PT403' using message = 'Deze code klopt niet.'; end if;

  if p_doe = 'aan' then
    insert into thuisapps.toestel (endpoint, wie, p256dh, auth) values (p_data ->> 'endpoint', v_wie, p_data ->> 'p256dh', p_data ->> 'auth')
    on conflict (endpoint) do update set wie = excluded.wie, p256dh = excluded.p256dh, auth = excluded.auth, op = now();
  elsif p_doe = 'heb' then
    -- Staat de melding op een ander toestel aan? Dan komt hij daar binnen, ook als je de training in Safari doet.
    return (select jsonb_build_object('n', count(*)) from thuisapps.toestel t where t.wie = v_wie);
  elsif p_doe = 'uit' then
    delete from thuisapps.toestel where endpoint = p_data ->> 'endpoint' and wie = v_wie;
  elsif p_doe = 'rust' then
    insert into thuisapps.rust (wie, id, eind, titel, tekst, adres)
    values (v_wie, left(p_data ->> 'id', 40), clock_timestamp() + make_interval(secs => least(greatest((p_data ->> 'over')::numeric, 0), 900000)::double precision / 1000),
      left(coalesce(p_data ->> 'titel', ''), 60), left(coalesce(p_data ->> 'tekst', ''), 160), left(coalesce(p_data ->> 'adres', ''), 60))
    on conflict (wie) do update set id = excluded.id, eind = excluded.eind, titel = excluded.titel, tekst = excluded.tekst, adres = excluded.adres;
  elsif p_doe = 'weg' then
    delete from thuisapps.rust where wie = v_wie and id = p_data ->> 'id';
  elsif p_doe = 'haal' then
    -- Is het tijd? Dan mag er precies een de melding sturen, want de rij gaat meteen weg.
    select * into r from thuisapps.rust x where x.wie = v_wie and x.id = p_data ->> 'id' for update;
    if not found then return null; end if;
    v_over := extract(epoch from r.eind - clock_timestamp()) * 1000;
    if v_over > 200 then return jsonb_build_object('over', round(v_over)); end if;
    delete from thuisapps.rust where wie = v_wie;
    return jsonb_build_object('titel', r.titel, 'tekst', r.tekst, 'adres', r.adres, 'toestellen',
      (select coalesce(jsonb_agg(jsonb_build_object('endpoint', t.endpoint, 'p256dh', t.p256dh, 'auth', t.auth)), '[]'::jsonb) from thuisapps.toestel t where t.wie = v_wie));
  else
    raise sqlstate 'PT400' using message = 'Dit kent de meldserver niet.';
  end if;
  return jsonb_build_object('ok', true);
end $$;

revoke all on all tables in schema thuisapps from public;
revoke all on function public.thuismelding(text, text, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.thuismelding(text, text, jsonb) to service_role;
