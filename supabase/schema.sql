-- Gaming Zone: live chat + news
-- Paste this whole file into Supabase → SQL Editor → Run.
-- It is safe to run again after changes (everything is "create if not exists" / "or replace").

create extension if not exists pg_cron;

-- ─────────────────────────────────────────────────────────────
-- Staff: the accounts allowed into /admin
-- ─────────────────────────────────────────────────────────────
create table if not exists public.staff (
  user_id uuid primary key references auth.users on delete cascade
);
alter table public.staff enable row level security;
-- No policies: nobody can read or change this table from the website.
-- Add the employee from the SQL Editor:
--   insert into public.staff (user_id) select id from auth.users where email = 'EMPLOYEE@EMAIL';

create or replace function public.is_staff()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.staff where user_id = auth.uid());
$$;
grant execute on function public.is_staff() to anon, authenticated;

-- ─────────────────────────────────────────────────────────────
-- Chats
-- ─────────────────────────────────────────────────────────────
create table if not exists public.chats (
  id                 uuid primary key default gen_random_uuid(),
  visitor_id         uuid not null default auth.uid() references auth.users on delete cascade,
  name               text not null check (char_length(btrim(name)) between 1 and 60),
  phone              text not null check (phone ~ '^\+[0-9]{7,15}$'),
  status             text not null default 'open' check (status in ('open', 'closed')),
  created_at         timestamptz not null default now(),
  last_message_at    timestamptz not null default now(),
  last_message       text,
  last_sender        text check (last_sender in ('visitor', 'staff')),
  staff_last_read_at timestamptz
);
create index if not exists chats_visitor_idx on public.chats (visitor_id, created_at desc);
create index if not exists chats_activity_idx on public.chats (last_message_at desc);

create table if not exists public.messages (
  id         bigint generated always as identity primary key,
  chat_id    uuid not null references public.chats on delete cascade,
  sender     text not null check (sender in ('visitor', 'staff')),
  body       text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists messages_chat_idx on public.messages (chat_id, created_at);
-- Name shown on staff replies (the staff member's display name, set on /admin).
alter table public.messages add column if not exists author_name text;

alter table public.chats enable row level security;
alter table public.messages enable row level security;

-- Visitors see only their own chat; staff see everything.
drop policy if exists "chats: read own or staff" on public.chats;
create policy "chats: read own or staff" on public.chats
  for select to authenticated
  using (visitor_id = auth.uid() or public.is_staff());

drop policy if exists "chats: visitor creates own" on public.chats;
create policy "chats: visitor creates own" on public.chats
  for insert to authenticated
  with check (visitor_id = auth.uid() and status = 'open');

drop policy if exists "chats: staff updates" on public.chats;
create policy "chats: staff updates" on public.chats
  for update to authenticated
  using (public.is_staff()) with check (public.is_staff());

drop policy if exists "chats: staff deletes" on public.chats;
create policy "chats: staff deletes" on public.chats
  for delete to authenticated
  using (public.is_staff());

drop policy if exists "messages: read own chat or staff" on public.messages;
create policy "messages: read own chat or staff" on public.messages
  for select to authenticated
  using (
    public.is_staff()
    or exists (select 1 from public.chats c where c.id = chat_id and c.visitor_id = auth.uid())
  );

drop policy if exists "messages: visitor or staff sends" on public.messages;
create policy "messages: visitor or staff sends" on public.messages
  for insert to authenticated
  with check (
    (sender = 'staff' and public.is_staff())
    or (sender = 'visitor'
        and exists (select 1 from public.chats c where c.id = chat_id and c.visitor_id = auth.uid()))
  );

-- ─────────────────────────────────────────────────────────────
-- Spam limits (enforced by the database, so they can't be skipped)
--   · a visitor can start at most 3 chats per 24 hours
--   · at most 20 messages per minute and 150 per hour in one chat
--   · messages are capped at 1000 characters (see the check above)
-- Supabase also limits anonymous sign-ins per IP address (Authentication → Rate Limits).
-- ─────────────────────────────────────────────────────────────
create or replace function public.limit_new_chats()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if (select count(*) from public.chats
      where visitor_id = new.visitor_id and created_at > now() - interval '24 hours') >= 3 then
    raise exception 'rate_limit: too many chats' using errcode = 'P0001';
  end if;
  new.name := btrim(new.name);
  return new;
end;
$$;
drop trigger if exists chats_limit on public.chats;
create trigger chats_limit before insert on public.chats
  for each row execute function public.limit_new_chats();

create or replace function public.limit_messages()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  new.body := btrim(new.body);
  new.created_at := now();
  -- Staff replies carry the name picked on /admin (Ildiar, Aco, Duli…); visitors never set one.
  if new.sender = 'staff' then
    new.author_name := left(nullif(btrim(new.author_name), ''), 30);
  else
    new.author_name := null;
  end if;
  if new.sender = 'visitor' then
    if (select count(*) from public.messages
        where chat_id = new.chat_id and sender = 'visitor' and created_at > now() - interval '1 minute') >= 20
    or (select count(*) from public.messages
        where chat_id = new.chat_id and sender = 'visitor' and created_at > now() - interval '1 hour') >= 150 then
      raise exception 'rate_limit: too many messages' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists messages_limit on public.messages;
create trigger messages_limit before insert on public.messages
  for each row execute function public.limit_messages();

-- Keep the inbox summary on the chat up to date, and reopen a closed chat when the visitor writes again.
create or replace function public.touch_chat()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  update public.chats set
    last_message_at    = new.created_at,
    last_message       = left(new.body, 140),
    last_sender        = new.sender,
    status             = case when new.sender = 'visitor' then 'open' else status end,
    staff_last_read_at = case when new.sender = 'staff' then new.created_at else staff_last_read_at end
  where id = new.chat_id;
  return null;
end;
$$;
drop trigger if exists messages_touch on public.messages;
create trigger messages_touch after insert on public.messages
  for each row execute function public.touch_chat();

-- Staff marks a chat as read (uses the database clock, so unread badges are exact).
create or replace function public.mark_chat_read(p_chat uuid)
returns void
language sql security definer set search_path = public
as $$
  update public.chats set staff_last_read_at = now() where id = p_chat and public.is_staff();
$$;
revoke execute on function public.mark_chat_read(uuid) from public, anon;
grant execute on function public.mark_chat_read(uuid) to authenticated;

-- ─────────────────────────────────────────────────────────────
-- News
-- ─────────────────────────────────────────────────────────────
create table if not exists public.news (
  id           uuid primary key default gen_random_uuid(),
  title        text not null check (char_length(btrim(title)) between 1 and 120),
  body         text not null check (char_length(body) between 1 and 5000),
  image_path   text,
  link_url     text check (link_url is null or link_url ~ '^https?://'),
  link_label   text check (link_label is null or char_length(link_label) <= 40),
  published    boolean not null default false,
  published_at timestamptz not null default now(),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists news_published_idx on public.news (published, published_at desc);

-- Several photos per post (the first one is the cover). Older posts keep their single image_path.
alter table public.news add column if not exists images text[] not null default '{}';
update public.news set images = array[image_path] where image_path is not null and cardinality(images) = 0;
alter table public.news drop constraint if exists news_images_max;
alter table public.news add constraint news_images_max check (cardinality(images) <= 10);
alter table public.news enable row level security;

drop policy if exists "news: public reads published" on public.news;
create policy "news: public reads published" on public.news
  for select to anon, authenticated
  using (published or public.is_staff());

drop policy if exists "news: staff writes" on public.news;
create policy "news: staff writes" on public.news
  for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

-- Images for news posts: public to view, only staff can upload/replace/delete. Max 5 MB each.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('news-images', 'news-images', true, 5242880, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "news-images: staff uploads" on storage.objects;
create policy "news-images: staff uploads" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'news-images' and public.is_staff());

drop policy if exists "news-images: staff updates" on storage.objects;
create policy "news-images: staff updates" on storage.objects
  for update to authenticated
  using (bucket_id = 'news-images' and public.is_staff());

drop policy if exists "news-images: staff deletes" on storage.objects;
create policy "news-images: staff deletes" on storage.objects
  for delete to authenticated
  using (bucket_id = 'news-images' and public.is_staff());

-- ─────────────────────────────────────────────────────────────
-- Realtime: push new messages and inbox changes to open browsers
-- ─────────────────────────────────────────────────────────────
do $$
begin
  if not exists (select 1 from pg_publication_tables
                 where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages') then
    alter publication supabase_realtime add table public.messages;
  end if;
  if not exists (select 1 from pg_publication_tables
                 where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'chats') then
    alter publication supabase_realtime add table public.chats;
  end if;
end $$;

-- ─────────────────────────────────────────────────────────────
-- Auto-delete: every night at 03:00 UTC
--   · chats (and their messages) 30 days after the last message
--   · anonymous visitor accounts older than 30 days that no longer have a chat
-- ─────────────────────────────────────────────────────────────
select cron.schedule(
  'gz-delete-old-chats',
  '0 3 * * *',
  $$
    delete from public.chats where last_message_at < now() - interval '30 days';
    delete from auth.users u
      where u.is_anonymous
        and u.created_at < now() - interval '30 days'
        and not exists (select 1 from public.chats c where c.visitor_id = u.id);
  $$
);
