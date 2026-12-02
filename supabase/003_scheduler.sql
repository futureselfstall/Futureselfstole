-- Dear Future Me: update #3, the every-5-minutes delivery timer (free, runs inside Supabase).
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run. Safe to run again.
-- Contains NO secrets: the database makes its own random token, and the website reads it from here.

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Where to call, and the token that proves the call comes from this database.
create table if not exists public.scheduler_config (
  id          int primary key default 1 check (id = 1),
  deliver_url text not null,
  token       text not null
);
alter table public.scheduler_config enable row level security;
revoke all on public.scheduler_config from anon, authenticated;
grant select on public.scheduler_config to service_role;

insert into public.scheduler_config (id, deliver_url, token)
values (
  1,
  'https://futureselfstole.vercel.app/api/cron/deliver',
  replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')
)
on conflict (id) do update set deliver_url = excluded.deliver_url;

-- Every 5 minutes, ask the website to send whatever is due.
select cron.unschedule('deliver-letters') where exists (select 1 from cron.job where jobname = 'deliver-letters');
select cron.schedule(
  'deliver-letters',
  '*/5 * * * *',
  $$
  select net.http_get(
    url := (select deliver_url from public.scheduler_config where id = 1),
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || (select token from public.scheduler_config where id = 1)
    ),
    timeout_milliseconds := 60000
  );
  $$
);

-- Check: should show one row: deliver-letters | */5 * * * * | true
select jobname, schedule, active from cron.job;
