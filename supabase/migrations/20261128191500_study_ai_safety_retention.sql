create extension if not exists pg_cron with schema pg_catalog;

do $$
declare
  existing_job_id bigint;
begin
  select jobid into existing_job_id
  from cron.job
  where jobname = 'cleanup-study-safety-events';

  if existing_job_id is not null then
    perform cron.unschedule(existing_job_id);
  end if;

  perform cron.schedule(
    'cleanup-study-safety-events',
    '0 3 * * *',
    $job$delete from public.study_safety_events where created_at < now() - interval '90 days'$job$
  );
end;
$$;
