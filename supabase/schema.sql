-- =====================================================================
-- LIGTAS KABABAYAN: DATABASE SCHEMA  (PostgreSQL + PostGIS, Supabase)
-- =====================================================================

-- =====================================================================
-- 1. EXTENSIONS AND TIME ZONE
-- =====================================================================
create extension if not exists postgis;
create extension if not exists pg_cron;

alter role anon          set timezone to 'Asia/Manila';
alter role authenticated set timezone to 'Asia/Manila';

-- =====================================================================
-- 2. TABLES
-- =====================================================================
create sequence if not exists report_seq;

create table if not exists barangays (
  id           serial primary key,
  name         text   not null,
  municipality text   not null,
  psgc         bigint,
  geom         geometry(MultiPolygon, 4326),
  constraint barangays_muni_name_key unique (municipality, name)
);

create table if not exists admins (
  user_id     uuid primary key references auth.users on delete cascade,
  barangay_id int references barangays,
  role        text not null default 'barangay_admin',
  full_name   text default '',
  created_at  timestamptz default now(),
  constraint admins_role_chk     check (role in ('super_admin', 'barangay_admin')),
  constraint admins_barangay_chk check (role = 'super_admin' or barangay_id is not null)
);

create table if not exists shelters (
  id          serial primary key,
  name        text not null,
  barangay_id int references barangays,
  capacity    int not null check (capacity > 0),
  occupied    int not null default 0 check (occupied >= 0),
  updated_at  timestamptz default now(),
  constraint shelters_occupied_chk check (occupied <= capacity)
);

create table if not exists reports (
  id          bigint generated always as identity primary key,
  -- code month (YYMM) uses Manila local time; sequence does not reset monthly
  code        text unique default 'LK-' || to_char(now() at time zone 'Asia/Manila', 'YYMM')
                                 || '-' || lpad(nextval('report_seq')::text, 4, '0'),
  client_id   uuid unique not null,
  user_id     uuid references auth.users on delete set null,
  level       int not null check (level between 1 and 5),
  lat         float8 not null check (lat between -90 and 90),
  lng         float8 not null check (lng between -180 and 180),
  barangay_id int references barangays,
  name        text default '',
  phone       text default '',
  head        text default '',
  vul         text[] default '{}',
  descr       text default '',
  address     text default '',
  status      text not null default 'new' check (status in ('new', 'ack', 'done')),
  status_by   uuid references auth.users on delete set null,
  status_at   timestamptz,
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

create table if not exists report_status_history (
  id         bigint generated always as identity primary key,
  report_id  bigint not null references reports(id) on delete cascade,
  old_status text,
  new_status text,
  changed_by uuid references auth.users on delete set null,
  changed_at timestamptz default now()
);

-- =====================================================================
-- 3. INDEXES
-- =====================================================================
create index        if not exists barangays_geom_idx on barangays using gist (geom);
create unique index if not exists barangays_psgc_key on barangays (psgc);
create index        if not exists reports_queue_idx  on reports (barangay_id, status);
create index        if not exists reports_user_idx   on reports (user_id, created_at);

-- =====================================================================
-- 4. SECURITY: ROW LEVEL SECURITY, HELPER FUNCTIONS, POLICIES, PRIVILEGES
-- =====================================================================
alter table barangays             enable row level security;
alter table admins                enable row level security;
alter table shelters              enable row level security;
alter table reports               enable row level security;
alter table report_status_history enable row level security;

create or replace function my_barangay()
returns int language sql stable security definer set search_path = public as
$$ select barangay_id from admins where user_id = (select auth.uid()) $$;

create or replace function is_super()
returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from admins
                   where user_id = (select auth.uid()) and role = 'super_admin') $$;

revoke all on function my_barangay() from public, anon;
revoke all on function is_super()    from public, anon;
grant execute on function my_barangay() to authenticated;
grant execute on function is_super()    to authenticated;

-- Policies
drop policy if exists barangays_public on barangays;
create policy barangays_public on barangays for select using (true);

drop policy if exists shelters_public on shelters;
create policy shelters_public on shelters for select using (true);

drop policy if exists admins_team on admins;
create policy admins_team on admins for select to authenticated
  using (user_id = (select auth.uid()) or barangay_id = my_barangay() or is_super());

drop policy if exists admin_read_reports on reports;
create policy admin_read_reports on reports for select to authenticated
  using (barangay_id = my_barangay() or is_super());

drop policy if exists citizen_read_own_reports on reports;
create policy citizen_read_own_reports on reports for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists admin_update_reports on reports;
create policy admin_update_reports on reports for update to authenticated
  using (barangay_id = my_barangay() or is_super());

drop policy if exists admin_update_shelters on shelters;
create policy admin_update_shelters on shelters for update to authenticated
  using (barangay_id = my_barangay() or is_super());

drop policy if exists super_insert_shelters on shelters;
create policy super_insert_shelters on shelters for insert to authenticated
  with check (is_super());

drop policy if exists super_delete_shelters on shelters;
create policy super_delete_shelters on shelters for delete to authenticated
  using (is_super());

drop policy if exists admin_read_history on report_status_history;
create policy admin_read_history on report_status_history for select to authenticated
  using (exists (select 1 from reports r
                  where r.id = report_status_history.report_id
                    and (r.barangay_id = my_barangay() or is_super())));

drop policy if exists history_citizen_read on report_status_history;
create policy history_citizen_read on report_status_history for select to authenticated
  using (exists (select 1 from reports r
                  where r.id = report_status_history.report_id
                    and r.user_id = (select auth.uid())));

-- Table privileges (defense in depth: start from nothing, grant only what is needed)
revoke all on barangays, admins, shelters, reports, report_status_history from anon, authenticated;

grant select on barangays to anon, authenticated;
grant select on shelters  to anon, authenticated;
grant select on admins    to authenticated;
grant select on reports   to authenticated;
grant select on report_status_history to authenticated;

grant update (status, address)              on reports  to authenticated;
grant update (occupied)                     on shelters to authenticated;
grant insert (name, barangay_id, capacity)  on shelters to authenticated;
grant delete                                on shelters to authenticated;
grant usage, select on sequence shelters_id_seq to authenticated;

-- =====================================================================
-- 5. TRIGGERS
-- =====================================================================
create or replace function stamp_report_status()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.status is distinct from old.status then
    new.status_by := (select auth.uid());
    new.status_at := now();
  end if;
  return new;
end $$;

drop trigger if exists reports_stamp_status on reports;
create trigger reports_stamp_status before update on reports
  for each row execute function stamp_report_status();

create or replace function stamp_shelter_updated()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists shelters_stamp_updated on shelters;
create trigger shelters_stamp_updated before update on shelters
  for each row execute function stamp_shelter_updated();

create or replace function touch_report_updated()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists reports_touch on reports;
create trigger reports_touch before update on reports
  for each row execute function touch_report_updated();

create or replace function log_report_status()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status then
    insert into report_status_history(report_id, old_status, new_status, changed_by)
    values (new.id, old.status, new.status, (select auth.uid()));
  end if;
  return new;
end $$;

drop trigger if exists reports_log_status on reports;
create trigger reports_log_status after update of status on reports
  for each row execute function log_report_status();

-- =====================================================================
-- 6. REALTIME
-- =====================================================================
do $$ begin
  alter publication supabase_realtime add table reports;
exception when duplicate_object then null;
end $$;

-- =====================================================================
-- 7. CITIZEN FUNCTIONS
-- =====================================================================
create or replace function submit_report(
  p_client_id uuid, p_level int, p_lat float8, p_lng float8,
  p_name text default '', p_phone text default '', p_head text default '',
  p_vul text[] default '{}', p_desc text default '')
returns table(report_code text, report_status text)
language plpgsql security definer set search_path = public, extensions as $$
declare
  uid uuid := auth.uid();
  b   int;
begin
  if uid is null then raise exception 'login_required'; end if;

  -- st_intersects (not st_contains) so points exactly on a boundary still match
  select id into b from barangays
   where st_intersects(geom, st_setsrid(st_point(p_lng, p_lat), 4326)) limit 1;
  if b is null then raise exception 'outside_area'; end if;

  if exists (
       select 1 from reports
        where user_id = uid
          and client_id <> p_client_id
          and status <> 'done'
          and created_at > now() - interval '3 hours')
  then
    raise exception 'request_ongoing';
  end if;

  insert into reports(client_id, user_id, level, lat, lng, barangay_id, name, phone, head, vul, descr)
  values (p_client_id, uid, p_level, p_lat, p_lng, b,
          left(p_name, 100), left(p_phone, 30), left(p_head, 20),
          coalesce(p_vul[1:10], '{}'), left(p_desc, 500))
  on conflict (client_id) do nothing;

  return query select r.code, r.status from reports r
                where r.client_id = p_client_id and r.user_id = uid;
end $$;

create or replace function update_report_details(
  p_client_id uuid, p_name text, p_phone text, p_head text, p_vul text[], p_desc text)
returns void language sql security definer set search_path = public as $$
  update reports
     set name = left(p_name, 100), phone = left(p_phone, 30), head = left(p_head, 20),
         vul = coalesce(p_vul[1:10], '{}'), descr = left(p_desc, 500)
   where client_id = p_client_id and user_id = (select auth.uid());
$$;

create or replace function get_my_open_report()
returns table(
  client_id uuid, report_code text, report_status text, level int,
  lat float8, lng float8, name text, phone text, head text,
  vul text[], descr text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select r.client_id, r.code, r.status, r.level, r.lat, r.lng,
         r.name, r.phone, r.head, r.vul, r.descr, r.created_at
    from reports r
   where r.user_id = (select auth.uid())
     and r.status <> 'done'
   order by r.created_at desc
   limit 1
$$;

create or replace function get_report_status(p_client_id uuid)
returns text language sql stable security definer set search_path = public as
$$ select status from reports where client_id = p_client_id and user_id = (select auth.uid()) $$;

-- A citizen can close their own report only after responders have acknowledged it.
create or replace function confirm_rescued(p_client_id uuid)
returns text
language plpgsql security definer set search_path = public as $$
declare s text;
begin
  update reports
     set status = 'done'
   where client_id = p_client_id
     and user_id = (select auth.uid())
     and status = 'ack';

  if not found then
    raise exception 'not_updated';
  end if;

  select status into s
    from reports
   where client_id = p_client_id
     and user_id = (select auth.uid());

  return s;
end $$;

revoke all on function submit_report(uuid, int, float8, float8, text, text, text, text[], text) from public, anon;
revoke all on function update_report_details(uuid, text, text, text, text[], text)               from public, anon;
revoke all on function get_my_open_report()                                                      from public, anon;
revoke all on function get_report_status(uuid)                                                   from public, anon;
revoke all on function confirm_rescued(uuid)                                                     from public, anon;
grant execute on function submit_report(uuid, int, float8, float8, text, text, text, text[], text) to authenticated;
grant execute on function update_report_details(uuid, text, text, text, text[], text)               to authenticated;
grant execute on function get_my_open_report()                                                      to authenticated;
grant execute on function get_report_status(uuid)                                                   to authenticated;
grant execute on function confirm_rescued(uuid)                                                     to authenticated;

-- =====================================================================
-- 8. ADMIN FUNCTIONS
-- =====================================================================
create or replace function add_admin(
  p_email        text,
  p_barangay     text default null,
  p_role         text default 'barangay_admin',
  p_name         text default '',
  p_municipality text default null)
returns text language plpgsql security definer set search_path = public, auth as $$
declare u uuid; b int; n int;
begin
  select id into u from auth.users where lower(email) = lower(p_email);
  if u is null then
    raise exception 'No user with email %. Create it in Authentication > Users first.', p_email;
  end if;

  if p_role = 'barangay_admin' then
    select count(*), min(id) into n, b from barangays
     where name = p_barangay
       and (p_municipality is null or municipality = p_municipality);
    if n = 0 then raise exception 'Barangay "%" not found', p_barangay; end if;
    if n > 1 then
      raise exception 'Barangay "%" exists in % municipalities; pass p_municipality', p_barangay, n;
    end if;
  end if;

  insert into admins(user_id, barangay_id, role, full_name)
  values (u, b, p_role, p_name)
  on conflict (user_id) do update
    set barangay_id = excluded.barangay_id,
        role        = excluded.role,
        full_name   = excluded.full_name;

  return p_email || ' is now ' || p_role || coalesce(' of ' || p_barangay, '');
end $$;

revoke all on function add_admin(text, text, text, text, text) from public, anon, authenticated;

-- Loads barangay boundaries from a GeoJSON FeatureCollection (used by import-barangays.mjs).
create or replace function import_barangays(
  p_geojson jsonb, p_municipality text,
  p_name_key text default 'name', p_code_key text default null)
returns integer
language plpgsql security definer set search_path = public, extensions as $$
declare n integer;
begin
  if p_geojson->>'type' is distinct from 'FeatureCollection' then
    raise exception 'Expected a GeoJSON FeatureCollection';
  end if;
  if coalesce(trim(p_municipality), '') = '' then
    raise exception 'Give the municipality name';
  end if;

  insert into barangays(name, municipality, psgc, geom)
  select trim(f->'properties'->>p_name_key),
         trim(p_municipality),
         case when p_code_key is null then null else (f->'properties'->>p_code_key)::bigint end,
         st_multi(st_collectionextract(
           st_makevalid(st_setsrid(st_geomfromgeojson((f->'geometry')::text), 4326)), 3))
    from jsonb_array_elements(p_geojson->'features') as f
   where coalesce(trim(f->'properties'->>p_name_key), '') <> ''
     and f->>'geometry' is not null
  on conflict (municipality, name) do update
    set geom = excluded.geom,
        psgc = coalesce(excluded.psgc, barangays.psgc);

  get diagnostics n = row_count;
  return n;
end $$;

revoke all on function import_barangays(jsonb, text, text, text) from public, anon, authenticated;
grant execute on function import_barangays(jsonb, text, text, text) to service_role;

-- =====================================================================
-- 9. PHILIPPINE TIME VIEWS
-- =====================================================================
create or replace view reports_pht with (security_invoker = true) as
select
  id, code, client_id, user_id, level, lat, lng, barangay_id,
  name, phone, head, vul, descr, address, status, status_by,
  (created_at at time zone 'Asia/Manila')                          as created_at_pht,
  to_char(created_at at time zone 'Asia/Manila', 'Mon DD, YYYY HH12:MI AM') as created_at_text,
  (status_at  at time zone 'Asia/Manila')                          as status_at_pht,
  to_char(status_at  at time zone 'Asia/Manila', 'Mon DD, YYYY HH12:MI AM') as status_at_text
from reports;

create or replace view shelters_pht with (security_invoker = true) as
select
  id, name, barangay_id, capacity, occupied,
  (updated_at at time zone 'Asia/Manila')                          as updated_at_pht,
  to_char(updated_at at time zone 'Asia/Manila', 'Mon DD, YYYY HH12:MI AM') as updated_at_text
from shelters;

revoke all on reports_pht, shelters_pht from public, anon;
grant select on reports_pht  to authenticated;
grant select on shelters_pht to anon, authenticated;

-- =====================================================================
-- 10. PRIVACY: ACCOUNT DELETION AND DATA RETENTION
-- =====================================================================
create or replace function delete_my_account()
returns void
language plpgsql security definer set search_path = public, auth as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'login_required'; end if;

  if exists (select 1 from reports where user_id = uid and status <> 'done') then
    raise exception 'request_ongoing';
  end if;

  if exists (select 1 from admins where user_id = uid) then
    raise exception 'admin_account';
  end if;

  update reports
     set name = '', phone = '', head = '', vul = '{}', descr = '', address = '',
         user_id = null
   where user_id = uid;

  delete from auth.users where id = uid;
end $$;

revoke all on function delete_my_account() from public, anon;
grant execute on function delete_my_account() to authenticated;

create or replace function anonymize_old_reports(p_months int default 12)
returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  update reports
     set name = '', phone = '', head = '', vul = '{}', descr = '', address = '',
         user_id = null,
         lat = round(lat::numeric, 3),
         lng = round(lng::numeric, 3)
   where coalesce(status_at, created_at) < now() - make_interval(months => p_months)
     and (name <> '' or phone <> '' or head <> '' or descr <> '' or address <> ''
          or vul <> '{}' or user_id is not null);
  get diagnostics n = row_count;
  return n;
end $$;

revoke all on function anonymize_old_reports(int) from public, anon, authenticated;

do $$
begin
  if exists (select 1 from cron.job where jobname = 'lk-anonymize-old-reports') then
    perform cron.unschedule('lk-anonymize-old-reports');
  end if;
  perform cron.schedule(
    'lk-anonymize-old-reports',
    '0 19 * * *',
    $cron$ select public.anonymize_old_reports(12) $cron$
  );
end $$;