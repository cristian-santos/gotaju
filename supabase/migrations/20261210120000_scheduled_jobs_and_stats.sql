-- =============================================================================
-- Gotaju — scheduled jobs (pg_cron) and anonymous statistics
--
--   * expire requests past their deadline ....... every hour
--   * anonymize requests closed 30+ days ago ..... daily, 3:00 in Sergipe
--   * delete access logs older than 6 months ..... daily, 3:30 in Sergipe
--   * statistics for the /impacto page (no personal data)
-- =============================================================================


-- -----------------------------------------------------------------------------
-- The pledge count freezes once the request is no longer active. This way,
-- deleting pledges during anonymization does not wipe the history used in
-- the statistics.
-- -----------------------------------------------------------------------------

create or replace function public.update_pledge_count()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.requests set pledge_count = pledge_count + 1
     where id = new.request_id and status = 'active';
    return new;
  else
    update public.requests set pledge_count = greatest(pledge_count - 1, 0)
     where id = old.request_id and status = 'active';
    return old;
  end if;
end;
$$;


-- -----------------------------------------------------------------------------
-- Jobs
-- -----------------------------------------------------------------------------

-- Requests whose deadline has passed leave the board.
create function public.expire_requests()
returns integer
language plpgsql security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  update public.requests
     set status = 'expired', closed_at = now()
   where status = 'active'
     and deadline < public.today_sergipe();
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- After 30 days closed, requests lose everything that identifies someone:
-- patient name, author, pledges and reports. Only the numbers remain.
-- Requests hidden by reports are deleted for good.
create function public.anonymize_requests()
returns integer
language plpgsql security definer
set search_path = ''
as $$
declare
  v_cutoff timestamptz := now() - make_interval(days => public.setting('days_until_anonymization'));
  v_ids    uuid[];
begin
  delete from public.requests
   where status = 'hidden' and closed_at < v_cutoff;

  select coalesce(array_agg(id), '{}') into v_ids
    from public.requests
   where status in ('closed', 'expired') and closed_at < v_cutoff;

  delete from public.request_private where request_id = any (v_ids);
  delete from public.pledges         where request_id = any (v_ids);
  delete from public.reports         where request_id = any (v_ids);

  update public.requests
     set status = 'anonymized', author_id = null, report_count = 0
   where id = any (v_ids);

  return cardinality(v_ids);
end;
$$;

-- Marco Civil, art. 15: keep access logs for 6 months, and no longer.
create function public.purge_access_logs()
returns integer
language plpgsql security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  delete from public.access_logs
   where created_at < now() - make_interval(months => public.setting('access_log_retention_months'));
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;


-- -----------------------------------------------------------------------------
-- Anonymous statistics (/impacto page)
-- Only counts requests that were really public (not hidden by reports).
-- -----------------------------------------------------------------------------

create function public.impact_stats()
returns jsonb
language sql stable security definer
set search_path = ''
as $$
  with valid as (
    select r.blood_type, r.donors_needed, r.pledge_count, r.status, s.short_name
      from public.requests r
      join public.collection_sites s on s.id = r.site_id
     where r.status <> 'hidden'
  )
  select jsonb_build_object(
    'requests',  (select count(*) from valid),
    'active',    (select count(*) from valid where status = 'active'),
    'fulfilled', (select count(*) from valid where pledge_count >= donors_needed),
    'pledges',   (select coalesce(sum(pledge_count), 0) from valid),
    'by_blood_type', coalesce((
      select jsonb_object_agg(blood_type, total)
        from (select blood_type, count(*) as total from valid group by blood_type) t
    ), '{}'::jsonb),
    'by_site', coalesce((
      select jsonb_object_agg(short_name, total)
        from (select short_name, count(*) as total from valid group by short_name) t
    ), '{}'::jsonb)
  )
$$;


-- -----------------------------------------------------------------------------
-- Privileges
-- -----------------------------------------------------------------------------

revoke execute on function public.expire_requests()    from public, anon, authenticated;
revoke execute on function public.anonymize_requests() from public, anon, authenticated;
revoke execute on function public.purge_access_logs()  from public, anon, authenticated;
grant  execute on function public.impact_stats()       to anon, authenticated;


-- -----------------------------------------------------------------------------
-- Schedules (times in UTC; Sergipe = UTC-3)
-- -----------------------------------------------------------------------------

create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule('gotaju-expire-requests',    '5 * * * *',  $$ select public.expire_requests() $$);
select cron.schedule('gotaju-anonymize-requests', '0 6 * * *',  $$ select public.anonymize_requests() $$);
select cron.schedule('gotaju-purge-access-logs',  '30 6 * * *', $$ select public.purge_access_logs() $$);
