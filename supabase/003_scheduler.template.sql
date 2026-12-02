-- Dear Future Me: update #3, the every-5-minutes delivery timer (free, runs inside Supabase).
-- Don't paste this template by hand. Run this instead, which fills in the values:
--   ./scripts/scheduler-sql.sh https://YOUR-SITE.vercel.app
-- then paste the copied SQL in Supabase: SQL Editor -> New query -> Run.
-- Safe to run again (for example after the website address changes).

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Store the address and the secret privately in Supabase Vault (not in the job's text).
delete from vault.secrets where name in ('deliver_url', 'cron_secret');
select vault.create_secret('__DELIVER_URL__', 'deliver_url');
select vault.create_secret('__CRON_SECRET__', 'cron_secret');

-- Every 5 minutes, ask the website to send whatever is due.
select cron.unschedule('deliver-letters') where exists (select 1 from cron.job where jobname = 'deliver-letters');
select cron.schedule(
  'deliver-letters',
  '*/5 * * * *',
  $$
  select net.http_get(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'deliver_url'),
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')
    ),
    timeout_milliseconds := 60000
  );
  $$
);

-- Check: should show one row named deliver-letters, schedule */5 * * * *
select jobid, jobname, schedule, active from cron.job;
