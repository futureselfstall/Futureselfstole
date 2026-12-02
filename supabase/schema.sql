-- Dear Future Me: database setup.
-- Run this once in a NEW Supabase project: Dashboard -> SQL Editor -> New query -> paste -> Run.
-- (Already ran the old version? Run 002_delivery_time.sql instead.)

-- One row per message or video waiting to be delivered.
create table public.letters (
  id            uuid primary key default gen_random_uuid(),
  kind          text not null check (kind in ('message', 'video')),
  email         text not null check (char_length(email) <= 254),
  message       text check (message is null or char_length(message) <= 2000),
  video_path    text unique,
  view_token    uuid not null unique default gen_random_uuid(),
  deliver_at    timestamptz not null,
  status        text not null default 'pending',
  claimed_at    timestamptz,
  attempts      int  not null default 0,
  last_error    text,
  sent_at       timestamptz,
  created_at    timestamptz not null default now(),
  constraint letters_status_check check (status in ('pending', 'sending', 'sent', 'failed')),
  constraint letter_has_content check (
    (kind = 'message' and message is not null and video_path is null) or
    (kind = 'video'   and video_path is not null and message is null)
  )
);

comment on table public.letters is 'Future-self messages and videos. Messages are deleted right after delivery; videos 30 days after.';

create index letters_due_idx on public.letters (deliver_at) where status in ('pending', 'sending');
create index letters_sent_idx on public.letters (sent_at) where status = 'sent';
create index letters_email_created_idx on public.letters (email, created_at);

-- Locked down: no public access. Only the website's server (secret key) can read or write.
alter table public.letters enable row level security;
revoke all on public.letters from anon, authenticated;
-- New Supabase projects don't grant this automatically: let the server (secret key) use the table.
grant select, insert, update, delete on public.letters to service_role;

-- Private bucket for videos, max 15 MB each.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('videos', 'videos', false, 15728640, array['video/mp4', 'video/webm', 'video/quicktime']);
