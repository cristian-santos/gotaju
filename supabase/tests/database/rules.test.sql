-- Database rule tests (pgTAP). Run with: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;

-- Start from an empty database (everything is undone by the final rollback).
delete from public.requests;
delete from public.access_logs;
delete from auth.users;

select plan(32);

-- -----------------------------------------------------------------------------
-- Setup: test users
--   A = request author   B = donor   C..G = reporters
-- -----------------------------------------------------------------------------
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'a@test.com'),
  ('22222222-2222-2222-2222-222222222222', 'b@test.com'),
  ('33333333-3333-3333-3333-333333333333', 'c@test.com'),
  ('44444444-4444-4444-4444-444444444444', 'd@test.com'),
  ('55555555-5555-5555-5555-555555555555', 'e@test.com'),
  ('66666666-6666-6666-6666-666666666666', 'f@test.com'),
  ('77777777-7777-7777-7777-777777777777', 'g@test.com');

select is((select count(*)::int from public.profiles), 7,
  'a profile is created automatically for each user');

-- C..G with a complete registration (A and B complete it through the API below).
update public.profiles set terms_accepted_at = now(), adult_declared_at = now()
 where id not in ('11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222');

-- -----------------------------------------------------------------------------
-- Visitor (anon)
-- -----------------------------------------------------------------------------
set local role anon;

select is((select count(*)::int from public.collection_sites), 2,
  'visitor sees the 2 collection sites');

select throws_ok($$ select * from public.profiles $$, '42501', null,
  'visitor cannot read profiles');

reset role;

-- -----------------------------------------------------------------------------
-- Author A: registration and request creation
-- -----------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

select throws_ok(
  $$ select public.create_request('A+', (select id from public.collection_sites where slug = 'hemose'),
       public.today_sergipe() + 7, 3, 'Maria da Silva', null, true) $$,
  'P0001', 'REGISTRATION_INCOMPLETE',
  'cannot create a request before accepting the terms and declaring adulthood');

update public.profiles set terms_accepted_at = now(), adult_declared_at = now()
 where id = '11111111-1111-1111-1111-111111111111';

select is((select count(*)::int from public.profiles), 1,
  'user only sees their own profile');

select throws_ok(
  $$ select public.create_request('A+', (select id from public.collection_sites where slug = 'hemose'),
       public.today_sergipe() + 7, 3, 'Maria da Silva', null, false) $$,
  'P0001', 'AUTHORIZATION_REQUIRED',
  'requires the patient authorization statement');

select throws_ok(
  $$ select public.create_request('A+', (select id from public.collection_sites where slug = 'hemose'),
       public.today_sergipe() + 31, 3, 'Maria da Silva', null, true) $$,
  'P0001', 'DEADLINE_TOO_FAR',
  'deadline cannot exceed 30 days');

select throws_ok(
  $$ select public.create_request('A+', (select id from public.collection_sites where slug = 'hemose'),
       public.today_sergipe() - 1, 3, 'Maria da Silva', null, true) $$,
  'P0001', 'DEADLINE_IN_PAST',
  'deadline cannot be in the past');

select throws_ok(
  $$ select public.create_request('Z+', (select id from public.collection_sites where slug = 'hemose'),
       public.today_sergipe() + 7, 3, 'Maria da Silva', null, true) $$,
  'P0001', 'INVALID_BLOOD_TYPE',
  'rejects an invalid blood type');

select lives_ok(
  $$ select public.create_request('A+', (select id from public.collection_sites where slug = 'hemose'),
       public.today_sergipe() + 30, 3, 'Maria da Silva', 'Internada no HUSE', true) $$,
  'creates a valid request with a deadline of exactly 30 days');

select throws_ok(
  $$ select public.create_request('O-', (select id from public.collection_sites where slug = 'ihhs'),
       public.today_sergipe() + 7, 1, 'João Souza', null, true) $$,
  'P0001', 'ACTIVE_REQUEST_EXISTS',
  'only 1 active request per account');

select is((select patient_name from public.request_private), 'Maria da Silva',
  'author sees the patient name of their own request');

select is((select count(*)::int from public.my_requests()), 1,
  'my_requests() lists the author''s request');

select throws_ok(
  $$ insert into public.pledges (request_id) select id from public.requests $$,
  '42501', null,
  'author cannot pledge to their own request');

reset role;

-- -----------------------------------------------------------------------------
-- Visitor sees the request, but neither the author nor the patient
-- -----------------------------------------------------------------------------
set local role anon;

select is((select count(*)::int from public.requests), 1,
  'visitor sees the active request on the board');

select throws_ok($$ select author_id from public.requests $$, '42501', null,
  'visitor cannot see who the author is');

select throws_ok($$ select patient_name from public.request_private $$, '42501', null,
  'visitor cannot read the patient name');

reset role;

-- -----------------------------------------------------------------------------
-- Donor B: only sees the patient name after pledging
-- -----------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);

select is((select count(*)::int from public.request_private), 0,
  'signed-in donor does not see the name before pledging');

select throws_ok(
  $$ insert into public.pledges (request_id) select id from public.requests $$,
  '42501', null,
  'cannot pledge without a complete registration');

update public.profiles set terms_accepted_at = now(), adult_declared_at = now()
 where id = '22222222-2222-2222-2222-222222222222';

select lives_ok(
  $$ insert into public.pledges (request_id) select id from public.requests $$,
  'donor pledges to donate');

select is((select pledge_count from public.requests), 1,
  'pledge count goes up');

select is((select patient_name from public.request_private), 'Maria da Silva',
  'pledged donor sees the patient name');

-- Donations and reminder
select throws_ok(
  $$ insert into public.donations (donated_on) values (public.today_sergipe() - 10) $$,
  'P0001', 'HEALTH_CONSENT_REQUIRED',
  'cannot record a donation without health data consent');

update public.profiles set health_consent_at = now(), sex = 'M', blood_type = 'O-', reminder_enabled = true
 where id = '22222222-2222-2222-2222-222222222222';

insert into public.donations (donated_on) values (public.today_sergipe() - 10);

select is((select next_eligible_on from public.donations), public.today_sergipe() + 50,
  'men: next donation 60 days after the last one');

select ok((select reminder_sent_at is null from public.donations),
  'reminder stays pending until the eligible date');

reset role;

select throws_ok(
  $$ update public.profiles set sex = 'F', health_consent_at = null
      where id = '22222222-2222-2222-2222-222222222222' $$,
  '23514', null,
  'health data cannot exist without consent');

-- -----------------------------------------------------------------------------
-- Reports: 5 reports hide the request
-- -----------------------------------------------------------------------------
set local role authenticated;

select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
insert into public.reports (request_id, reason) select id, 'fake' from public.requests where status = 'active';

select throws_ok(
  $$ insert into public.reports (request_id, reason) select id, 'scam' from public.requests where status = 'active' $$,
  '23505', null,
  'each person can report the same request only once');

select set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
insert into public.reports (request_id, reason) select id, 'fake' from public.requests where status = 'active';
select set_config('request.jwt.claims', '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated"}', true);
insert into public.reports (request_id, reason) select id, 'fake' from public.requests where status = 'active';
select set_config('request.jwt.claims', '{"sub":"66666666-6666-6666-6666-666666666666","role":"authenticated"}', true);
insert into public.reports (request_id, reason) select id, 'fake' from public.requests where status = 'active';

reset role;
select is((select status from public.requests), 'active',
  'with 4 reports the request stays on the board');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"77777777-7777-7777-7777-777777777777","role":"authenticated"}', true);
insert into public.reports (request_id, reason) select id, 'fake' from public.requests where status = 'active';
reset role;

select is((select status from public.requests), 'hidden',
  'with 5 reports the request is hidden');

set local role anon;
select is((select count(*)::int from public.requests), 0,
  'hidden request leaves the public board');
reset role;

-- -----------------------------------------------------------------------------
-- Author account deletion
-- -----------------------------------------------------------------------------
-- New request by C, then C deletes the account.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
select public.create_request('ANY', (select id from public.collection_sites where slug = 'ihhs'),
  public.today_sergipe() + 5, 2, 'José Santos', null, true);
reset role;

delete from auth.users where id = '33333333-3333-3333-3333-333333333333';

select is(
  (select status from public.requests where blood_type = 'ANY'), 'closed',
  'active request is closed when the author deletes the account');

select is(
  (select count(*)::int from public.request_private rp
     join public.requests r on r.id = rp.request_id where r.blood_type = 'ANY'), 0,
  'patient name is deleted when the author deletes the account');

select * from finish();
rollback;
