-- =============================================================================
-- Gotaju — initial database schema
--
-- Principles:
--   * Every table has Row Level Security (RLS) enabled.
--   * The `anon` (visitor) and `authenticated` (signed-in) roles only get the
--     privileges granted explicitly at the end of this file.
--   * Writes to requests go through functions (RPC) that enforce the rules.
--   * Error messages are UPPERCASE codes that the app translates for the user.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- Settings and utilities
-- -----------------------------------------------------------------------------

create table public.settings (
  key         text primary key,
  value       integer not null,
  description text not null
);

insert into public.settings (key, value, description) values
  ('reports_to_hide',             5,  'Reports from distinct users that hide a request'),
  ('max_deadline_days',           30, 'Maximum request deadline, in days from creation'),
  ('days_until_anonymization',    30, 'Days after closing until a request is anonymized'),
  ('access_log_retention_months', 6,  'Months to keep access logs (Marco Civil da Internet, art. 15)');

create function public.setting(p_key text)
returns integer
language sql stable security definer
set search_path = ''
as $$
  select value from public.settings where key = p_key
$$;

-- Today's date in Sergipe's time zone (UTC-3, no daylight saving time).
create function public.today_sergipe()
returns date
language sql stable
set search_path = ''
as $$
  select (now() at time zone 'America/Maceio')::date
$$;

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;


-- -----------------------------------------------------------------------------
-- Collection sites (fixed list)
-- -----------------------------------------------------------------------------

create table public.collection_sites (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique,
  name          text not null,
  short_name    text not null,
  address       text not null,
  neighborhood  text not null,
  city          text not null,
  opening_hours text not null,
  website       text,
  active        boolean not null default true,
  sort_order    smallint not null default 0
);

-- The only collection sites in Sergipe. They live in a migration (not in the
-- seed) so they also exist in production. Values are user-facing (Portuguese).
insert into public.collection_sites (slug, name, short_name, address, neighborhood, city, opening_hours, sort_order) values
  ('hemose',
   'Hemose — Centro de Hemoterapia de Sergipe',
   'Hemose',
   'Av. Prof. José Bonifácio Fortes Neto, 400',
   'Capucho', 'Aracaju',
   'Segunda a sexta, das 7h30 às 17h',
   1),
  ('ihhs',
   'IHHS — Instituto de Hematologia e Hemoterapia de Sergipe',
   'IHHS',
   'Rua Guilhermino Rezende, 187',
   'Salgado Filho / São José', 'Aracaju',
   'Segunda a quinta, das 7h às 17h; sexta, das 7h às 16h; sábado, das 8h às 12h (não abre em feriados)',
   2);


-- -----------------------------------------------------------------------------
-- Profiles (one per Supabase Auth user)
-- -----------------------------------------------------------------------------

create table public.profiles (
  id                uuid primary key references auth.users (id) on delete cascade,
  city              text check (city is null or char_length(city) between 2 and 80),
  blood_type        text check (blood_type in ('A+','A-','B+','B-','AB+','AB-','O+','O-')),
  sex               text check (sex in ('M','F')),
  health_consent_at timestamptz,
  reminder_enabled  boolean not null default false,
  terms_accepted_at timestamptz,
  adult_declared_at timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),

  -- Health data only exists with specific consent (LGPD, art. 11, I).
  constraint profiles_health_data_requires_consent
    check (health_consent_at is not null or (blood_type is null and sex is null)),
  -- The reminder needs the sex to compute the interval between donations.
  constraint profiles_reminder_requires_sex
    check (not reminder_enabled or (health_consent_at is not null and sex is not null))
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Creates the profile automatically when someone signs up.
create function public.create_profile_for_new_user()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.create_profile_for_new_user();

-- True if the user accepted the terms and declared being 18 or older.
create function public.registration_complete(p_user uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = p_user
      and terms_accepted_at is not null
      and adult_declared_at is not null
  )
$$;


-- -----------------------------------------------------------------------------
-- Donations recorded by the donor
-- -----------------------------------------------------------------------------

create table public.donations (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  donated_on       date not null,
  next_eligible_on date not null,
  -- Set when the reminder was sent OR skipped (old donation, or superseded
  -- by a more recent one).
  reminder_sent_at timestamptz,
  created_at       timestamptz not null default now(),
  unique (user_id, donated_on)
);

create index donations_pending_reminders
  on public.donations (next_eligible_on)
  where reminder_sent_at is null;

create function public.prepare_donation()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_profile public.profiles%rowtype;
begin
  select * into v_profile from public.profiles where id = new.user_id;

  if v_profile.health_consent_at is null then
    raise exception 'HEALTH_CONSENT_REQUIRED';
  end if;
  if v_profile.sex is null then
    raise exception 'SEX_REQUIRED';
  end if;
  if new.donated_on > public.today_sergipe() then
    raise exception 'DONATION_DATE_IN_FUTURE';
  end if;
  if new.donated_on < public.today_sergipe() - 365 then
    raise exception 'DONATION_DATE_TOO_OLD';
  end if;

  -- Minimum interval: 60 days for men, 90 for women.
  new.next_eligible_on := new.donated_on + case v_profile.sex when 'M' then 60 else 90 end;
  new.reminder_sent_at := null;

  -- No reminder if the person is already eligible or a more recent donation exists.
  if new.next_eligible_on <= public.today_sergipe()
     or exists (select 1 from public.donations
                where user_id = new.user_id and donated_on >= new.donated_on) then
    new.reminder_sent_at := now();
  end if;

  return new;
end;
$$;

create trigger donations_prepare
  before insert on public.donations
  for each row execute function public.prepare_donation();

-- A new donation makes the reminders of older ones unnecessary.
create function public.skip_previous_reminders()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  update public.donations
     set reminder_sent_at = now()
   where user_id = new.user_id
     and id <> new.id
     and donated_on < new.donated_on
     and reminder_sent_at is null;
  return new;
end;
$$;

create trigger donations_skip_previous_reminders
  after insert on public.donations
  for each row execute function public.skip_previous_reminders();


-- -----------------------------------------------------------------------------
-- Donation requests
-- -----------------------------------------------------------------------------

-- Public part of the request. The patient's name lives in `request_private`.
create table public.requests (
  id            uuid primary key default gen_random_uuid(),
  author_id     uuid references public.profiles (id) on delete set null,
  blood_type    text not null check (blood_type in ('A+','A-','B+','B-','AB+','AB-','O+','O-','ANY')),
  site_id       uuid not null references public.collection_sites (id),
  deadline      date not null,
  donors_needed smallint not null check (donors_needed between 1 and 50),
  pledge_count  integer not null default 0 check (pledge_count >= 0),
  report_count  integer not null default 0 check (report_count >= 0),
  status        text not null default 'active'
                check (status in ('active','closed','expired','hidden','anonymized')),
  closed_at     timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),

  constraint requests_closed_at_matches_status
    check ((status = 'active') = (closed_at is null))
);

-- At most one active request per account.
create unique index requests_one_active_per_author
  on public.requests (author_id)
  where status = 'active';

create index requests_active_by_deadline
  on public.requests (deadline)
  where status = 'active';

create trigger requests_set_updated_at
  before update on public.requests
  for each row execute function public.set_updated_at();

-- Validates the deadline: not in the past and within the limit (30 days).
create function public.validate_request_deadline()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_limit date;
begin
  if tg_op = 'UPDATE' and new.deadline = old.deadline then
    return new;
  end if;

  v_limit := (new.created_at at time zone 'America/Maceio')::date
             + public.setting('max_deadline_days');

  if new.deadline < public.today_sergipe() then
    raise exception 'DEADLINE_IN_PAST';
  end if;
  if new.deadline > v_limit then
    raise exception 'DEADLINE_TOO_FAR';
  end if;

  return new;
end;
$$;

create trigger requests_validate_deadline
  before insert or update of deadline on public.requests
  for each row execute function public.validate_request_deadline();

-- If the author deletes the account (author_id becomes null), the request is closed.
create function public.close_request_without_author()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if new.author_id is null and old.author_id is not null and new.status = 'active' then
    new.status := 'closed';
    new.closed_at := now();
  end if;
  return new;
end;
$$;

create trigger requests_close_without_author
  before update of author_id on public.requests
  for each row execute function public.close_request_without_author();


-- Sensitive part of the request (third-party health data).
create table public.request_private (
  request_id                uuid primary key references public.requests (id) on delete cascade,
  patient_name              text not null check (char_length(btrim(patient_name)) between 3 and 120),
  notes                     text check (notes is null or char_length(notes) <= 500),
  authorization_declared_at timestamptz not null default now()
);

-- ... and the patient's name is deleted as soon as the author leaves.
create function public.delete_private_data_without_author()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if new.author_id is null and old.author_id is not null then
    delete from public.request_private where request_id = new.id;
  end if;
  return new;
end;
$$;

create trigger requests_delete_private_without_author
  after update of author_id on public.requests
  for each row execute function public.delete_private_data_without_author();


-- -----------------------------------------------------------------------------
-- Pledges ("vou doar")
-- -----------------------------------------------------------------------------

create table public.pledges (
  request_id uuid not null references public.requests (id) on delete cascade,
  user_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (request_id, user_id)
);

create index pledges_by_user on public.pledges (user_id);

create function public.update_pledge_count()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.requests set pledge_count = pledge_count + 1 where id = new.request_id;
    return new;
  else
    update public.requests set pledge_count = greatest(pledge_count - 1, 0) where id = old.request_id;
    return old;
  end if;
end;
$$;

create trigger pledges_update_count
  after insert or delete on public.pledges
  for each row execute function public.update_pledge_count();


-- -----------------------------------------------------------------------------
-- Reports
-- -----------------------------------------------------------------------------

create table public.reports (
  request_id uuid not null references public.requests (id) on delete cascade,
  user_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  reason     text not null check (reason in ('fake','blood_sale','scam','offensive','duplicate','other')),
  created_at timestamptz not null default now(),
  primary key (request_id, user_id)
);

-- Counts the report and hides the request when the configured limit is reached.
create function public.process_report()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_limit integer := public.setting('reports_to_hide');
begin
  update public.requests
     set report_count = report_count + 1,
         status       = case when status = 'active' and report_count + 1 >= v_limit
                             then 'hidden' else status end,
         closed_at    = case when status = 'active' and report_count + 1 >= v_limit
                             then now() else closed_at end
   where id = new.request_id;
  return new;
end;
$$;

create trigger reports_process
  after insert on public.reports
  for each row execute function public.process_report();


-- -----------------------------------------------------------------------------
-- Access logs (Marco Civil da Internet, art. 15)
-- No foreign key: they must be kept even if the account is deleted.
-- -----------------------------------------------------------------------------

create table public.access_logs (
  id         bigint generated always as identity primary key,
  user_id    uuid,
  ip         inet,
  action     text not null,
  created_at timestamptz not null default now()
);

create index access_logs_by_date on public.access_logs (created_at);


-- -----------------------------------------------------------------------------
-- Helper functions for the RLS policies
-- (security definer avoids recursion between policies and hides author_id)
-- -----------------------------------------------------------------------------

create function public.is_request_author(p_request uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.requests
    where id = p_request and author_id = (select auth.uid())
  )
$$;

create function public.has_pledged(p_request uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.pledges
    where request_id = p_request and user_id = (select auth.uid())
  )
$$;

-- Can pledge or report: request is active, user is not the author, and the
-- registration is complete.
create function public.can_interact_with_request(p_request uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select public.registration_complete((select auth.uid()))
     and exists (
       select 1 from public.requests
       where id = p_request
         and status = 'active'
         and author_id is distinct from (select auth.uid())
     )
$$;


-- -----------------------------------------------------------------------------
-- Request write functions (called by the app via RPC)
-- -----------------------------------------------------------------------------

create function public.require_complete_registration()
returns uuid
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;
  if not public.registration_complete(v_uid) then
    raise exception 'REGISTRATION_INCOMPLETE';
  end if;
  return v_uid;
end;
$$;

create function public.validate_request_data(p_blood_type text, p_site_id uuid)
returns void
language plpgsql stable security definer
set search_path = ''
as $$
begin
  if p_blood_type is null
     or p_blood_type not in ('A+','A-','B+','B-','AB+','AB-','O+','O-','ANY') then
    raise exception 'INVALID_BLOOD_TYPE';
  end if;
  if not exists (select 1 from public.collection_sites where id = p_site_id and active) then
    raise exception 'INVALID_SITE';
  end if;
end;
$$;

create function public.create_request(
  p_blood_type    text,
  p_site_id       uuid,
  p_deadline      date,
  p_donors_needed integer,
  p_patient_name  text,
  p_notes         text,
  p_authorization boolean
)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid uuid := public.require_complete_registration();
  v_id  uuid;
begin
  if not coalesce(p_authorization, false) then
    raise exception 'AUTHORIZATION_REQUIRED';
  end if;
  perform public.validate_request_data(p_blood_type, p_site_id);
  if exists (select 1 from public.requests where author_id = v_uid and status = 'active') then
    raise exception 'ACTIVE_REQUEST_EXISTS';
  end if;

  insert into public.requests (author_id, blood_type, site_id, deadline, donors_needed)
  values (v_uid, p_blood_type, p_site_id, p_deadline, p_donors_needed)
  returning id into v_id;

  insert into public.request_private (request_id, patient_name, notes)
  values (v_id, btrim(p_patient_name), nullif(btrim(p_notes), ''));

  return v_id;
end;
$$;

create function public.update_request(
  p_request_id    uuid,
  p_blood_type    text,
  p_site_id       uuid,
  p_deadline      date,
  p_donors_needed integer,
  p_patient_name  text,
  p_notes         text
)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid uuid := public.require_complete_registration();
begin
  if not exists (select 1 from public.requests
                 where id = p_request_id and author_id = v_uid and status = 'active') then
    raise exception 'REQUEST_NOT_FOUND';
  end if;
  perform public.validate_request_data(p_blood_type, p_site_id);

  update public.requests
     set blood_type    = p_blood_type,
         site_id       = p_site_id,
         deadline      = p_deadline,
         donors_needed = p_donors_needed
   where id = p_request_id;

  update public.request_private
     set patient_name = btrim(p_patient_name),
         notes        = nullif(btrim(p_notes), '')
   where request_id = p_request_id;
end;
$$;

create function public.close_request(p_request_id uuid)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid uuid := public.require_complete_registration();
begin
  update public.requests
     set status = 'closed', closed_at = now()
   where id = p_request_id and author_id = v_uid and status = 'active';

  if not found then
    raise exception 'REQUEST_NOT_FOUND';
  end if;
end;
$$;

-- The signed-in user's requests (any status). Needed because `author_id` is
-- not exposed by the API.
create function public.my_requests()
returns table (
  id            uuid,
  blood_type    text,
  site_id       uuid,
  deadline      date,
  donors_needed smallint,
  pledge_count  integer,
  status        text,
  closed_at     timestamptz,
  created_at    timestamptz
)
language sql stable security definer
set search_path = ''
as $$
  select id, blood_type, site_id, deadline, donors_needed, pledge_count,
         status, closed_at, created_at
    from public.requests
   where author_id = (select auth.uid())
   order by created_at desc
$$;


-- -----------------------------------------------------------------------------
-- Row Level Security
-- -----------------------------------------------------------------------------

alter table public.settings         enable row level security;
alter table public.collection_sites enable row level security;
alter table public.profiles         enable row level security;
alter table public.donations        enable row level security;
alter table public.requests         enable row level security;
alter table public.request_private  enable row level security;
alter table public.pledges          enable row level security;
alter table public.reports          enable row level security;
alter table public.access_logs      enable row level security;

-- settings, access_logs: no policies = nobody can access them through the API.

create policy "collection sites are public"
  on public.collection_sites for select
  to anon, authenticated
  using (active);

create policy "users read their own profile"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()));

create policy "users update their own profile"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "users read their own donations"
  on public.donations for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "users record their own donations"
  on public.donations for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy "users delete their own donations"
  on public.donations for delete
  to authenticated
  using (user_id = (select auth.uid()));

create policy "active requests are public; authors and pledgers see theirs"
  on public.requests for select
  to anon, authenticated
  using (
    status = 'active'
    or public.is_request_author(id)
    or public.has_pledged(id)
  );

create policy "patient name only for the author and pledgers"
  on public.request_private for select
  to authenticated
  using (
    public.is_request_author(request_id)
    or public.has_pledged(request_id)
  );

create policy "users read their own pledges"
  on public.pledges for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "users pledge to donate"
  on public.pledges for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and public.can_interact_with_request(request_id)
  );

create policy "users cancel their own pledge"
  on public.pledges for delete
  to authenticated
  using (user_id = (select auth.uid()));

create policy "users read their own reports"
  on public.reports for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "users report a request"
  on public.reports for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and public.can_interact_with_request(request_id)
  );


-- -----------------------------------------------------------------------------
-- Privileges: start from zero and grant only what is needed
-- -----------------------------------------------------------------------------

revoke all on all tables    in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

grant select on public.collection_sites to anon, authenticated;

grant select on public.profiles to authenticated;
grant update (city, blood_type, sex, health_consent_at, reminder_enabled,
              terms_accepted_at, adult_declared_at)
  on public.profiles to authenticated;

grant select on public.donations to authenticated;
grant insert (donated_on) on public.donations to authenticated;
grant delete on public.donations to authenticated;

-- author_id and report_count are not exposed.
grant select (id, blood_type, site_id, deadline, donors_needed, pledge_count,
              status, closed_at, created_at)
  on public.requests to anon, authenticated;

grant select (request_id, patient_name, notes) on public.request_private to authenticated;

grant select on public.pledges to authenticated;
grant insert (request_id) on public.pledges to authenticated;
grant delete on public.pledges to authenticated;

grant select (request_id, reason, created_at) on public.reports to authenticated;
grant insert (request_id, reason) on public.reports to authenticated;

-- Functions used by the RLS policies (must be executable by the roles).
grant execute on function public.is_request_author(uuid)         to anon, authenticated;
grant execute on function public.has_pledged(uuid)               to anon, authenticated;
grant execute on function public.can_interact_with_request(uuid) to authenticated;
grant execute on function public.today_sergipe()                 to anon, authenticated;

-- App RPCs.
grant execute on function public.create_request(text, uuid, date, integer, text, text, boolean) to authenticated;
grant execute on function public.update_request(uuid, text, uuid, date, integer, text, text)    to authenticated;
grant execute on function public.close_request(uuid) to authenticated;
grant execute on function public.my_requests()       to authenticated;

-- New tables and functions do not get privileges automatically.
alter default privileges in schema public revoke all on tables    from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
