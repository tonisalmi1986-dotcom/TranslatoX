create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 60),
  created_at timestamptz not null default now()
);

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    left(coalesce(nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''), 'Translator'), 60)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists create_profile_after_signup on auth.users;
create trigger create_profile_after_signup
after insert on auth.users
for each row execute procedure public.create_profile_for_new_user();

create table if not exists public.user_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role = 'admin'),
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

create or replace function public.is_community_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = auth.uid() and role = 'admin'
  );
$$;

revoke all on function public.is_community_admin() from public;
grant execute on function public.is_community_admin() to anon, authenticated;

create table if not exists public.community_posts (
  id uuid primary key default gen_random_uuid(),
  language_code text not null check (language_code in ('en', 'no', 'fi')),
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 3000),
  image_path text,
  voice_path text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

create index if not exists community_posts_language_status_created_idx
  on public.community_posts (language_code, status, created_at desc);
create index if not exists community_posts_author_created_idx
  on public.community_posts (author_id, created_at desc);

create table if not exists public.community_reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null check (char_length(btrim(reason)) between 3 and 500),
  created_at timestamptz not null default now(),
  unique (post_id, reporter_id)
);

create table if not exists public.community_settings (
  singleton boolean primary key default true check (singleton),
  voice_sharing_enabled boolean not null default false,
  updated_at timestamptz not null default now()
);

insert into public.community_settings (singleton, voice_sharing_enabled)
values (true, false)
on conflict (singleton) do nothing;

create table if not exists public.community_voice_messages (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null unique references public.community_posts(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  storage_path text not null unique,
  created_at timestamptz not null default now(),
  expires_at timestamptz generated always as (created_at + interval '29 days') stored
);

create index if not exists community_voice_messages_expiry_idx
  on public.community_voice_messages (expires_at);

create or replace function public.set_voice_message_creation_time()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.created_at = now();
  return new;
end;
$$;

drop trigger if exists set_voice_message_creation_time on public.community_voice_messages;
create trigger set_voice_message_creation_time
before insert on public.community_voice_messages
for each row execute procedure public.set_voice_message_creation_time();

create table if not exists public.report_notification_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  report_updates boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.user_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  report_id uuid not null references public.community_reports(id) on delete cascade,
  post_status text not null check (post_status in ('approved', 'rejected')),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  unique (report_id, post_status)
);

create or replace function public.notify_opted_in_reporters_of_review()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.status is distinct from old.status
    and new.status in ('approved', 'rejected') then
    insert into public.user_notifications (user_id, report_id, post_status)
    select reports.reporter_id, reports.id, new.status
    from public.community_reports as reports
    join public.report_notification_preferences as preferences
      on preferences.user_id = reports.reporter_id
    where reports.post_id = new.id
      and preferences.report_updates = true
    on conflict (report_id, post_status) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists notify_opted_in_reporters_of_review on public.community_posts;
create trigger notify_opted_in_reporters_of_review
after update of status on public.community_posts
for each row execute procedure public.notify_opted_in_reporters_of_review();

create or replace function public.remove_my_voice_message(p_post_id uuid)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  message_path text;
begin
  if auth.uid() is null then
    raise exception 'Sign in is required to remove a voice message.';
  end if;

  select voice.storage_path
    into message_path
    from public.community_voice_messages as voice
    join public.community_posts as post on post.id = voice.post_id
    where voice.post_id = p_post_id
      and voice.owner_id = auth.uid()
      and post.author_id = auth.uid()
    for update of voice, post;

  if message_path is null then
    return null;
  end if;

  update public.community_posts
    set voice_path = null
    where id = p_post_id and author_id = auth.uid();
  delete from public.community_voice_messages where post_id = p_post_id and owner_id = auth.uid();
  return message_path;
end;
$$;

revoke all on function public.remove_my_voice_message(uuid) from public;
grant execute on function public.remove_my_voice_message(uuid) to authenticated;

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.community_posts enable row level security;
alter table public.community_reports enable row level security;
alter table public.community_settings enable row level security;
alter table public.community_voice_messages enable row level security;
alter table public.report_notification_preferences enable row level security;
alter table public.user_notifications enable row level security;

create policy "Members can read their own profile"
  on public.profiles for select to authenticated using (id = auth.uid());
create policy "Authors of published posts are visible"
  on public.profiles for select to anon, authenticated
  using (
    exists (
      select 1 from public.community_posts
      where author_id = id and status = 'approved'
    )
  );
create policy "Admins can read all profiles"
  on public.profiles for select to authenticated using (public.is_community_admin());
create policy "Members can create their own profile"
  on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "Members can edit their own profile"
  on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "Members can read their role and admins can read all roles"
  on public.user_roles for select to authenticated
  using (user_id = auth.uid() or public.is_community_admin());

create policy "Approved posts and own pending posts are visible"
  on public.community_posts for select to anon, authenticated
  using (status = 'approved' or author_id = auth.uid() or public.is_community_admin());
create policy "Signed-in members can submit pending posts"
  on public.community_posts for insert to authenticated
  with check (
    author_id = auth.uid()
    and status = 'pending'
    and (voice_path is null or exists (
      select 1 from public.community_settings
      where singleton and voice_sharing_enabled
    ))
  );
create policy "Admins can moderate posts"
  on public.community_posts for update to authenticated
  using (public.is_community_admin())
  with check (public.is_community_admin());
create policy "Members can delete their own pending posts"
  on public.community_posts for delete to authenticated
  using (author_id = auth.uid() and status = 'pending');
create policy "Admins can remove posts"
  on public.community_posts for delete to authenticated
  using (public.is_community_admin());

create policy "Members can submit one report per post"
  on public.community_reports for insert to authenticated
  with check (
    reporter_id = auth.uid()
    and exists (
      select 1 from public.community_posts
      where id = post_id and status = 'approved'
    )
  );
create policy "Reporters and admins can read reports"
  on public.community_reports for select to authenticated
  using (reporter_id = auth.uid() or public.is_community_admin());

create policy "Community moderation status is visible"
  on public.community_settings for select to anon, authenticated
  using (true);
create policy "Only admins can change community settings"
  on public.community_settings for update to authenticated
  using (public.is_community_admin())
  with check (public.is_community_admin());

create policy "Owners and approved posts can read unexpired voice metadata"
  on public.community_voice_messages for select to anon, authenticated
  using (
    expires_at > now()
    and (
      owner_id = auth.uid()
      or public.is_community_admin()
      or exists (
        select 1 from public.community_posts
        where id = post_id and status = 'approved'
      )
    )
  );
create policy "Members can attach voice notes only to their own pending post"
  on public.community_voice_messages for insert to authenticated
  with check (
    owner_id = auth.uid()
    and (storage_path like auth.uid()::text || '/%')
    and exists (
      select 1 from public.community_settings
      where singleton and voice_sharing_enabled
    )
    and exists (
      select 1 from public.community_posts
      where id = post_id
        and author_id = auth.uid()
        and voice_path = storage_path
        and status = 'pending'
    )
  );
create policy "Members can manage their own report notification preference"
  on public.report_notification_preferences for select to authenticated
  using (user_id = auth.uid());
create policy "Members can enable their own report notifications"
  on public.report_notification_preferences for insert to authenticated
  with check (user_id = auth.uid());
create policy "Members can update their own report notification preference"
  on public.report_notification_preferences for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "Members can read their own report review notifications"
  on public.user_notifications for select to authenticated
  using (user_id = auth.uid());
create policy "Members can mark their own report notifications read"
  on public.user_notifications for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
create policy "Members can clear their own report notifications"
  on public.user_notifications for delete to authenticated
  using (user_id = auth.uid());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('community-media', 'community-media', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('community-voice', 'community-voice', false, 5242880, array['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/aac', 'audio/wav'])
on conflict (id) do update set
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = array['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/aac', 'audio/wav'];

create policy "Members upload only into their own folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'community-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy "Only approved media or own pending media can be read"
  on storage.objects for select to anon, authenticated
  using (
    bucket_id = 'community-media'
    and (
      exists (
        select 1 from public.community_posts
        where image_path = name and status = 'approved'
      )
      or (
        auth.uid() is not null
        and (storage.foldername(name))[1] = auth.uid()::text
      )
      or public.is_community_admin()
    )
  );
create policy "Members can remove their own unused uploads"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'community-media'
    and (storage.foldername(name))[1] = auth.uid()::text
    and not exists (
      select 1 from public.community_posts
      where image_path = name
    )
  );

create policy "Members can upload consented voice notes to their own folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'community-voice'
    and (storage.foldername(name))[1] = auth.uid()::text
    and exists (
      select 1 from public.community_settings
      where singleton and voice_sharing_enabled
    )
    and exists (
      select 1
      from public.community_voice_messages as voices
      join public.community_posts as posts on posts.id = voices.post_id
      where voices.storage_path = name
        and voices.owner_id = auth.uid()
        and voices.expires_at > now()
        and posts.author_id = auth.uid()
        and posts.status = 'pending'
    )
  );
create policy "Only owners or approved posts can read unexpired voice notes"
  on storage.objects for select to anon, authenticated
  using (
    bucket_id = 'community-voice'
    and exists (
      select 1 from public.community_voice_messages as voices
      join public.community_posts as posts on posts.id = voices.post_id
      where voices.storage_path = name
        and voices.expires_at > now()
        and (
          voices.owner_id = auth.uid()
          or posts.status = 'approved'
          or public.is_community_admin()
        )
    )
  );
create policy "Owners can remove their own voice recordings"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'community-voice'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create or replace function public.get_public_project_stats()
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'registeredUsers', (select count(*) from public.profiles),
    'approvedDiscussionPosts', (select count(*) from public.community_posts where status = 'approved'),
    'approvedPostsByLanguage', coalesce((
      select jsonb_object_agg(language_code, post_count)
      from (
        select language_code, count(*) as post_count
        from public.community_posts
        where status = 'approved'
        group by language_code
      ) as language_counts
    ), '{}'::jsonb)
  );
$$;

revoke all on function public.get_public_project_stats() from public;
grant execute on function public.get_public_project_stats() to anon, authenticated;
