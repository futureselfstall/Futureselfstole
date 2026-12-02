-- Dear Future Me: update #2, delivery at a chosen time (not just a date).
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run.
-- Safe to run on the existing stall database (any existing letters get 9:00 AM India time).

-- 1. Exact delivery moment instead of a day.
alter table public.letters add column if not exists deliver_at timestamptz;
update public.letters
  set deliver_at = (deliver_on::timestamp + time '09:00') at time zone 'Asia/Kolkata'
  where deliver_at is null;
alter table public.letters alter column deliver_at set not null;

drop index if exists public.letters_due_idx;
alter table public.letters drop column if exists deliver_on;

-- 2. "sending" status, so two scheduler runs can never send the same letter twice.
alter table public.letters add column if not exists claimed_at timestamptz;
alter table public.letters drop constraint if exists letters_status_check;
alter table public.letters add constraint letters_status_check
  check (status in ('pending', 'sending', 'sent', 'failed'));

create index if not exists letters_due_idx on public.letters (deliver_at) where status in ('pending', 'sending');
