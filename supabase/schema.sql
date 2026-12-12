-- Run this file in the Supabase SQL editor once for a new project.
-- The public anon key is safe to expose only when RLS remains enabled.

create extension if not exists pgcrypto;

create table if not exists public.life_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  author_name text not null check (char_length(author_name) between 1 and 40),
  category text not null check (category in ('日常', '爱好', '见闻', '感想')),
  title text not null check (char_length(title) between 1 and 60),
  body text not null check (char_length(body) between 1 and 600),
  image_url text,
  image_urls text[] not null default '{}',
  created_at timestamptz not null default now()
);

alter table public.life_posts
  add column if not exists image_urls text[] not null default '{}';

create table if not exists public.community_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  author_name text not null check (char_length(author_name) between 1 and 40),
  content text not null check (char_length(content) between 1 and 240),
  created_at timestamptz not null default now()
);

create index if not exists life_posts_created_at_idx
  on public.life_posts (created_at desc);

create index if not exists community_messages_created_at_idx
  on public.community_messages (created_at desc);

alter table public.life_posts enable row level security;
alter table public.community_messages enable row level security;

revoke select on public.life_posts from anon;
grant select on public.life_posts to authenticated;
grant insert, update, delete on public.life_posts to authenticated;
grant select on public.community_messages to anon, authenticated;
grant insert, update, delete on public.community_messages to authenticated;

drop policy if exists "Public can read life posts" on public.life_posts;
drop policy if exists "Signed-in users can read life posts" on public.life_posts;
create policy "Signed-in users can read life posts"
  on public.life_posts for select
  to authenticated
  using (true);

drop policy if exists "Users can create their own life posts" on public.life_posts;
create policy "Users can create their own life posts"
  on public.life_posts for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own life posts" on public.life_posts;
create policy "Users can update their own life posts"
  on public.life_posts for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own life posts" on public.life_posts;
create policy "Users can delete their own life posts"
  on public.life_posts for delete
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Public can read community messages" on public.community_messages;
create policy "Public can read community messages"
  on public.community_messages for select
  to anon, authenticated
  using (true);

drop policy if exists "Users can create their own community messages" on public.community_messages;
create policy "Users can create their own community messages"
  on public.community_messages for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own community messages" on public.community_messages;
create policy "Users can update their own community messages"
  on public.community_messages for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own community messages" on public.community_messages;
create policy "Users can delete their own community messages"
  on public.community_messages for delete
  to authenticated
  using (auth.uid() = user_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'life-media',
  'life-media',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can read life media" on storage.objects;
drop policy if exists "Signed-in users can read life media" on storage.objects;
create policy "Signed-in users can read life media"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'life-media');

drop policy if exists "Users can upload life media" on storage.objects;
create policy "Users can upload life media"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'life-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can update their own life media" on storage.objects;
create policy "Users can update their own life media"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'life-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'life-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can delete their own life media" on storage.objects;
create policy "Users can delete their own life media"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'life-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'community_messages'
  ) then
    alter publication supabase_realtime add table public.community_messages;
  end if;
end
$$;
