-- Tests for the scheduled jobs and the statistics (pgTAP).
-- Run with: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;

-- Start from an empty database (everything is undone by the final rollback).
delete from public.requests;
delete from public.access_logs;
delete from auth.users;

select plan(17);

-- -----------------------------------------------------------------------------
-- Setup (as superuser: writes straight to the tables, bypassing RLS)
--   A = author   B = donor   C = reporter
-- -----------------------------------------------------------------------------
insert into auth.users (id, email) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'a@jobs.com'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'b@jobs.com'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'c@jobs.com');
update public.profiles set terms_accepted_at = now(), adult_declared_at = now();

-- Disable the deadline trigger only to create requests "in the past".
alter table public.requests disable trigger requests_validate_deadline;

insert into public.requests (id, author_id, blood_type, site_id, deadline, donors_needed, created_at) values
  -- 1: active, deadline yesterday -> must expire
  ('00000000-0000-0000-0000-000000000001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'O-',
   (select id from public.collection_sites where slug = 'hemose'), public.today_sergipe() - 1, 2, now() - interval '10 days'),
  -- 2: active, deadline tomorrow -> stays active
  ('00000000-0000-0000-0000-000000000002', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'A+',
   (select id from public.collection_sites where slug = 'ihhs'), public.today_sergipe() + 1, 1, now());

insert into public.requests (id, author_id, blood_type, site_id, deadline, donors_needed, status, closed_at, created_at) values
  -- 3: closed 40 days ago -> must be anonymized
  ('00000000-0000-0000-0000-000000000003', 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'B+',
   (select id from public.collection_sites where slug = 'hemose'), public.today_sergipe() - 45, 1, 'closed', now() - interval '40 days', now() - interval '50 days'),
  -- 4: closed 5 days ago -> not yet
  ('00000000-0000-0000-0000-000000000004', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'AB-',
   (select id from public.collection_sites where slug = 'hemose'), public.today_sergipe() - 5, 1, 'closed', now() - interval '5 days', now() - interval '20 days'),
  -- 5: hidden by reports 40 days ago -> must be deleted
  ('00000000-0000-0000-0000-000000000005', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'O+',
   (select id from public.collection_sites where slug = 'ihhs'), public.today_sergipe() - 40, 1, 'hidden', now() - interval '40 days', now() - interval '45 days');

alter table public.requests enable trigger requests_validate_deadline;

insert into public.request_private (request_id, patient_name) values
  ('00000000-0000-0000-0000-000000000001', 'Paciente Um'),
  ('00000000-0000-0000-0000-000000000003', 'Paciente Três'),
  ('00000000-0000-0000-0000-000000000004', 'Paciente Quatro');

-- B pledges to request 1 while it is active (count goes up to 1).
insert into public.pledges (request_id, user_id) values
  ('00000000-0000-0000-0000-000000000001', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb');
-- Request 3 already closed, with 1 old pledge and 1 old report.
update public.requests set pledge_count = 1 where id = '00000000-0000-0000-0000-000000000003';
insert into public.pledges (request_id, user_id) values
  ('00000000-0000-0000-0000-000000000003', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');
insert into public.reports (request_id, user_id, reason) values
  ('00000000-0000-0000-0000-000000000003', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'other');

select is((select pledge_count from public.requests where id = '00000000-0000-0000-0000-000000000003'), 1,
  'a pledge on an already closed request does not change the count');

-- -----------------------------------------------------------------------------
-- Expire
-- -----------------------------------------------------------------------------
select is(public.expire_requests(), 1, 'expires only the request past its deadline');
select is((select status from public.requests where id = '00000000-0000-0000-0000-000000000001'), 'expired',
  'overdue request becomes expired');
select isnt((select closed_at from public.requests where id = '00000000-0000-0000-0000-000000000001'), null,
  'expired request gets a closing date');
select is((select status from public.requests where id = '00000000-0000-0000-0000-000000000002'), 'active',
  'request within its deadline stays active');

-- Cancelling the pledge after expiry does not erase the history.
delete from public.pledges where request_id = '00000000-0000-0000-0000-000000000001';
select is((select pledge_count from public.requests where id = '00000000-0000-0000-0000-000000000001'), 1,
  'pledge count freezes once the request is no longer active');

-- -----------------------------------------------------------------------------
-- Anonymize
-- -----------------------------------------------------------------------------
select is(public.anonymize_requests(), 1, 'anonymizes only the request closed more than 30 days ago');

select is((select status from public.requests where id = '00000000-0000-0000-0000-000000000003'), 'anonymized',
  'old request becomes anonymized');
select is((select author_id from public.requests where id = '00000000-0000-0000-0000-000000000003'), null,
  'anonymization removes the author');
select is((select count(*)::int from public.request_private where request_id = '00000000-0000-0000-0000-000000000003'), 0,
  'anonymization deletes the patient name');
select is((select count(*)::int from public.pledges where request_id = '00000000-0000-0000-0000-000000000003')
        + (select count(*)::int from public.reports where request_id = '00000000-0000-0000-0000-000000000003'), 0,
  'anonymization deletes pledges and reports');
select is((select pledge_count from public.requests where id = '00000000-0000-0000-0000-000000000003'), 1,
  'anonymization keeps the number of pledges');
select is((select status from public.requests where id = '00000000-0000-0000-0000-000000000004'), 'closed',
  'request closed a few days ago is not anonymized');
select is((select count(*)::int from public.requests where id = '00000000-0000-0000-0000-000000000005'), 0,
  'request hidden by reports is deleted');

-- -----------------------------------------------------------------------------
-- Access logs
-- -----------------------------------------------------------------------------
insert into public.access_logs (user_id, action, created_at) values
  (null, 'login', now() - interval '7 months'),
  (null, 'login', now() - interval '1 month');
select is(public.purge_access_logs(), 1, 'deletes only logs older than 6 months');

-- -----------------------------------------------------------------------------
-- Statistics and privileges
-- -----------------------------------------------------------------------------
set local role anon;

select is(
  (select (s->>'requests')::int || '/' || (s->>'pledges')::int || '/' || (s->>'fulfilled')::int
     from public.impact_stats() s),
  '4/2/1',
  'visitor sees statistics (anonymized counts; hidden does not)');

select throws_ok($$ select public.expire_requests() $$, '42501', null,
  'visitor cannot run the jobs');

reset role;

select * from finish();
rollback;
