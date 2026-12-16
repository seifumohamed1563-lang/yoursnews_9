-- =============================================================================
-- Global Video — Supabase Schema, Triggers, Realtime & Storage Policies
-- Run this complete script in your Supabase Dashboard -> SQL Editor
-- =============================================================================

-- 1. PROFILES TABLE (with full registration fields)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  handle text unique not null,
  display_name text not null,
  full_name text not null default '',
  country text not null default '',
  gender text not null default '',
  date_of_birth date,
  phone text not null default '',
  bio text not null default '',
  avatar_url text,
  avatar_color text not null default '#2B3344',
  verified boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.profiles add column if not exists full_name text not null default '';
alter table public.profiles add column if not exists country text not null default '';
alter table public.profiles add column if not exists gender text not null default '';
alter table public.profiles add column if not exists date_of_birth date;
alter table public.profiles add column if not exists phone text not null default '';

alter table public.profiles enable row level security;

drop policy if exists "Profiles are publicly readable" on public.profiles;
create policy "Profiles are publicly readable"
  on public.profiles for select
  using (true);

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Automatically create/sync a profile row when a new user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base_handle text;
  final_handle text;
  display_val text;
  full_name_val text;
  country_val text;
  gender_val text;
  dob_val date;
  phone_val text;
  avatar_val text;
begin
  full_name_val := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    split_part(coalesce(new.email, 'Creator'), '@', 1)
  );

  base_handle := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'handle'), ''),
    '@' || regexp_replace(full_name_val, '[^a-zA-Z0-9._]', '', 'g')
  );
  if base_handle = '@' or base_handle = '' then
    base_handle := '@creator';
  end if;
  if left(base_handle, 1) <> '@' then
    base_handle := '@' || base_handle;
  end if;
  final_handle := lower(base_handle);

  if exists (select 1 from public.profiles where handle = final_handle) then
    final_handle := final_handle || '_' || substr(new.id::text, 1, 4);
  end if;

  display_val := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    full_name_val
  );
  country_val := coalesce(trim(new.raw_user_meta_data ->> 'country'), '');
  gender_val := coalesce(trim(new.raw_user_meta_data ->> 'gender'), '');
  phone_val := coalesce(nullif(trim(new.phone), ''), trim(new.raw_user_meta_data ->> 'phone'), '');
  avatar_val := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'avatar_url'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'picture'), ''),
    null
  );

  begin
    dob_val := nullif(trim(new.raw_user_meta_data ->> 'date_of_birth'), '')::date;
  exception when others then
    dob_val := null;
  end;

  insert into public.profiles (
    id, handle, display_name, full_name, country, gender, date_of_birth, phone, bio, avatar_url, avatar_color
  )
  values (
    new.id, final_handle, display_val, full_name_val, country_val, gender_val, dob_val, phone_val, '', avatar_val, '#2B3344'
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. VIDEOS TABLE
create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  video_url text not null,
  poster_url text,
  caption text not null,
  hashtags text[] not null default '{}'::text[],
  category text not null check (category in ('Education', 'Entertainment', 'News', 'Music', 'Tech')),
  audio_title text not null default 'Original Sound',
  likes_count integer not null default 0,
  comments_count integer not null default 0,
  bookmarks_count integer not null default 0,
  shares_count integer not null default 0,
  reposts_count integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.videos add column if not exists reposts_count integer not null default 0;

create index if not exists videos_created_at_idx on public.videos (created_at desc);
create index if not exists videos_user_id_idx on public.videos (user_id);

alter table public.videos enable row level security;

drop policy if exists "Videos are publicly readable" on public.videos;
create policy "Videos are publicly readable"
  on public.videos for select
  using (true);

drop policy if exists "Authenticated users can upload videos" on public.videos;
create policy "Authenticated users can upload videos"
  on public.videos for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Owners can update their own videos" on public.videos;
create policy "Owners can update their own videos"
  on public.videos for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Owners can delete their own videos" on public.videos;
create policy "Owners can delete their own videos"
  on public.videos for delete
  to authenticated
  using (auth.uid() = user_id);

-- 3. LIKES TABLE
create table if not exists public.likes (
  id uuid primary key default gen_random_uuid(),
  video_id uuid not null references public.videos(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (video_id, user_id)
);

create index if not exists likes_video_id_idx on public.likes (video_id);
create index if not exists likes_user_id_idx on public.likes (user_id);

alter table public.likes enable row level security;

drop policy if exists "Likes are publicly readable" on public.likes;
create policy "Likes are publicly readable"
  on public.likes for select
  using (true);

drop policy if exists "Authenticated users can like videos" on public.likes;
create policy "Authenticated users can like videos"
  on public.likes for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can unlike their own likes" on public.likes;
create policy "Users can unlike their own likes"
  on public.likes for delete
  to authenticated
  using (auth.uid() = user_id);

create or replace function public.sync_video_likes_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (tg_op = 'INSERT') then
    update public.videos
      set likes_count = likes_count + 1
      where id = new.video_id;
    return new;
  elsif (tg_op = 'DELETE') then
    update public.videos
      set likes_count = greatest(0, likes_count - 1)
      where id = old.video_id;
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists on_like_changed on public.likes;
create trigger on_like_changed
  after insert or delete on public.likes
  for each row execute function public.sync_video_likes_count();

-- 4. REPOSTS TABLE
create table if not exists public.reposts (
  id uuid primary key default gen_random_uuid(),
  video_id uuid not null references public.videos(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (video_id, user_id)
);

create index if not exists reposts_video_id_idx on public.reposts (video_id);

alter table public.reposts enable row level security;

drop policy if exists "Reposts are publicly readable" on public.reposts;
create policy "Reposts are publicly readable"
  on public.reposts for select
  using (true);

drop policy if exists "Authenticated users can repost videos" on public.reposts;
create policy "Authenticated users can repost videos"
  on public.reposts for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can remove their own reposts" on public.reposts;
create policy "Users can remove their own reposts"
  on public.reposts for delete
  to authenticated
  using (auth.uid() = user_id);

create or replace function public.sync_video_reposts_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (tg_op = 'INSERT') then
    update public.videos
      set reposts_count = reposts_count + 1
      where id = new.video_id;
    return new;
  elsif (tg_op = 'DELETE') then
    update public.videos
      set reposts_count = greatest(0, reposts_count - 1)
      where id = old.video_id;
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists on_repost_changed on public.reposts;
create trigger on_repost_changed
  after insert or delete on public.reposts
  for each row execute function public.sync_video_reposts_count();

-- 5. COMMENTS TABLE
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  video_id uuid not null references public.videos(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  text text not null check (char_length(trim(text)) > 0 and char_length(text) <= 500),
  likes_count integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists comments_video_id_idx on public.comments (video_id, created_at desc);

alter table public.comments enable row level security;

drop policy if exists "Comments are publicly readable" on public.comments;
create policy "Comments are publicly readable"
  on public.comments for select
  using (true);

drop policy if exists "Authenticated users can post comments" on public.comments;
create policy "Authenticated users can post comments"
  on public.comments for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own comments" on public.comments;
create policy "Users can delete their own comments"
  on public.comments for delete
  to authenticated
  using (auth.uid() = user_id);

create or replace function public.sync_video_comments_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (tg_op = 'INSERT') then
    update public.videos
      set comments_count = comments_count + 1
      where id = new.video_id;
    return new;
  elsif (tg_op = 'DELETE') then
    update public.videos
      set comments_count = greatest(0, comments_count - 1)
      where id = old.video_id;
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists on_comment_changed on public.comments;
create trigger on_comment_changed
  after insert or delete on public.comments
  for each row execute function public.sync_video_comments_count();

-- 6. DIRECT MESSAGES TABLE (Real-Time Chat, Voice Notes, Read Receipts & Video Sharing)
create table if not exists public.direct_messages (
  id uuid primary key default gen_random_uuid(),
  thread_key text not null,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  text text not null default '',
  audio_url text,
  audio_duration integer,
  read_at timestamptz,
  shared_video jsonb,
  created_at timestamptz not null default now()
);

alter table public.direct_messages add column if not exists audio_url text;
alter table public.direct_messages add column if not exists audio_duration integer;
alter table public.direct_messages add column if not exists read_at timestamptz;

create index if not exists direct_messages_thread_idx on public.direct_messages (thread_key, created_at asc);
create index if not exists direct_messages_recipient_idx on public.direct_messages (recipient_id, created_at desc);

alter table public.direct_messages enable row level security;

drop policy if exists "Participants can read their messages" on public.direct_messages;
create policy "Participants can read their messages"
  on public.direct_messages for select
  to authenticated
  using (auth.uid() = sender_id or auth.uid() = recipient_id);

drop policy if exists "Users can send direct messages" on public.direct_messages;
create policy "Users can send direct messages"
  on public.direct_messages for insert
  to authenticated
  with check (auth.uid() = sender_id);

drop policy if exists "Recipients can mark messages read" on public.direct_messages;
create policy "Recipients can mark messages read"
  on public.direct_messages for update
  to authenticated
  using (auth.uid() = recipient_id)
  with check (auth.uid() = recipient_id);

-- 7. FOLLOWS TABLE
create table if not exists public.follows (
  id uuid primary key default gen_random_uuid(),
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (follower_id, following_id),
  check (follower_id <> following_id)
);

create index if not exists follows_follower_idx on public.follows (follower_id);
create index if not exists follows_following_idx on public.follows (following_id);

alter table public.follows enable row level security;

drop policy if exists "Follows are publicly readable" on public.follows;
create policy "Follows are publicly readable"
  on public.follows for select
  using (true);

drop policy if exists "Users can follow creators" on public.follows;
create policy "Users can follow creators"
  on public.follows for insert
  to authenticated
  with check (auth.uid() = follower_id);

drop policy if exists "Users can unfollow creators" on public.follows;
create policy "Users can unfollow creators"
  on public.follows for delete
  to authenticated
  using (auth.uid() = follower_id);

-- Atomic share increment RPC (allows any viewer to increment share count & notify owner)
create or replace function public.increment_video_share(target_video_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  new_shares integer;
  video_owner uuid;
  video_poster text;
  actor_uid uuid;
  actor_prof record;
begin
  update public.videos
    set shares_count = shares_count + 1
    where id = target_video_id
    returning shares_count, user_id, poster_url
    into new_shares, video_owner, video_poster;

  actor_uid := auth.uid();
  if actor_uid is not null and video_owner is not null and video_owner <> actor_uid then
    select handle, display_name, avatar_color
      into actor_prof
      from public.profiles
      where id = actor_uid;

    insert into public.notifications (
      recipient_id, actor_id, actor_handle, actor_name, actor_color,
      type, message, video_id, poster_url
    )
    values (
      video_owner,
      actor_uid,
      coalesce(actor_prof.handle, '@creator'),
      coalesce(actor_prof.display_name, 'Creator'),
      coalesce(actor_prof.avatar_color, '#2B3344'),
      'share',
      'shared your video',
      target_video_id,
      video_poster
    );
  end if;

  return coalesce(new_shares, 0);
end;
$$;

-- 8. NOTIFICATIONS TABLE (TikTok-style Real-Time Activity Feed)
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  actor_handle text not null default '@creator',
  actor_name text not null default 'Creator',
  actor_color text not null default '#2B3344',
  type text not null check (type in ('like', 'comment', 'repost', 'share', 'follow', 'message')),
  message text not null,
  video_id uuid references public.videos(id) on delete cascade,
  comment_id uuid references public.comments(id) on delete cascade,
  thread_key text,
  poster_url text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists notifications_recipient_idx
  on public.notifications (recipient_id, created_at desc);
create index if not exists notifications_unread_idx
  on public.notifications (recipient_id, read)
  where read = false;

alter table public.notifications enable row level security;

drop policy if exists "Users can read their own notifications" on public.notifications;
create policy "Users can read their own notifications"
  on public.notifications for select
  to authenticated
  using (auth.uid() = recipient_id);

drop policy if exists "Users can update their own notifications" on public.notifications;
create policy "Users can update their own notifications"
  on public.notifications for update
  to authenticated
  using (auth.uid() = recipient_id)
  with check (auth.uid() = recipient_id);

drop policy if exists "Authenticated users can insert notifications" on public.notifications;
create policy "Authenticated users can insert notifications"
  on public.notifications for insert
  to authenticated
  with check (auth.uid() = actor_id);

create or replace function public.notify_on_like()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner uuid;
  v_poster text;
  p_rec record;
begin
  select user_id, poster_url into v_owner, v_poster
    from public.videos where id = new.video_id;

  if v_owner is null or v_owner = new.user_id then
    return new;
  end if;

  select handle, display_name, avatar_color into p_rec
    from public.profiles where id = new.user_id;

  insert into public.notifications (
    recipient_id, actor_id, actor_handle, actor_name, actor_color,
    type, message, video_id, poster_url
  )
  values (
    v_owner,
    new.user_id,
    coalesce(p_rec.handle, '@creator'),
    coalesce(p_rec.display_name, 'Creator'),
    coalesce(p_rec.avatar_color, '#2B3344'),
    'like',
    'liked your video',
    new.video_id,
    v_poster
  );
  return new;
end;
$$;

drop trigger if exists on_like_notify on public.likes;
create trigger on_like_notify
  after insert on public.likes
  for each row execute function public.notify_on_like();

create or replace function public.notify_on_comment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner uuid;
  v_poster text;
  p_rec record;
begin
  select user_id, poster_url into v_owner, v_poster
    from public.videos where id = new.video_id;

  if v_owner is null or v_owner = new.user_id then
    return new;
  end if;

  select handle, display_name, avatar_color into p_rec
    from public.profiles where id = new.user_id;

  insert into public.notifications (
    recipient_id, actor_id, actor_handle, actor_name, actor_color,
    type, message, video_id, comment_id, poster_url
  )
  values (
    v_owner,
    new.user_id,
    coalesce(p_rec.handle, '@creator'),
    coalesce(p_rec.display_name, 'Creator'),
    coalesce(p_rec.avatar_color, '#2B3344'),
    'comment',
    'commented: "' || left(new.text, 80) || '"',
    new.video_id,
    new.id,
    v_poster
  );
  return new;
end;
$$;

drop trigger if exists on_comment_notify on public.comments;
create trigger on_comment_notify
  after insert on public.comments
  for each row execute function public.notify_on_comment();

create or replace function public.notify_on_repost()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner uuid;
  v_poster text;
  p_rec record;
begin
  select user_id, poster_url into v_owner, v_poster
    from public.videos where id = new.video_id;

  if v_owner is null or v_owner = new.user_id then
    return new;
  end if;

  select handle, display_name, avatar_color into p_rec
    from public.profiles where id = new.user_id;

  insert into public.notifications (
    recipient_id, actor_id, actor_handle, actor_name, actor_color,
    type, message, video_id, poster_url
  )
  values (
    v_owner,
    new.user_id,
    coalesce(p_rec.handle, '@creator'),
    coalesce(p_rec.display_name, 'Creator'),
    coalesce(p_rec.avatar_color, '#2B3344'),
    'repost',
    'reposted your video',
    new.video_id,
    v_poster
  );
  return new;
end;
$$;

drop trigger if exists on_repost_notify on public.reposts;
create trigger on_repost_notify
  after insert on public.reposts
  for each row execute function public.notify_on_repost();

create or replace function public.notify_on_follow()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  p_rec record;
begin
  if new.following_id = new.follower_id then
    return new;
  end if;

  select handle, display_name, avatar_color into p_rec
    from public.profiles where id = new.follower_id;

  insert into public.notifications (
    recipient_id, actor_id, actor_handle, actor_name, actor_color,
    type, message
  )
  values (
    new.following_id,
    new.follower_id,
    coalesce(p_rec.handle, '@creator'),
    coalesce(p_rec.display_name, 'Creator'),
    coalesce(p_rec.avatar_color, '#2B3344'),
    'follow',
    'started following you'
  );
  return new;
end;
$$;

drop trigger if exists on_follow_notify on public.follows;
create trigger on_follow_notify
  after insert on public.follows
  for each row execute function public.notify_on_follow();

create or replace function public.notify_on_direct_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  p_rec record;
  snippet text;
begin
  if new.recipient_id = new.sender_id then
    return new;
  end if;

  select handle, display_name, avatar_color into p_rec
    from public.profiles where id = new.sender_id;

  if new.shared_video is not null then
    snippet := 'sent you a video';
  else
    snippet := 'sent you a message: "' || left(coalesce(nullif(trim(new.text), ''), 'New message'), 70) || '"';
  end if;

  insert into public.notifications (
    recipient_id, actor_id, actor_handle, actor_name, actor_color,
    type, message, thread_key
  )
  values (
    new.recipient_id,
    new.sender_id,
    coalesce(p_rec.handle, '@creator'),
    coalesce(p_rec.display_name, 'Creator'),
    coalesce(p_rec.avatar_color, '#2B3344'),
    'message',
    snippet,
    new.thread_key
  );
  return new;
end;
$$;

drop trigger if exists on_dm_notify on public.direct_messages;
create trigger on_dm_notify
  after insert on public.direct_messages
  for each row execute function public.notify_on_direct_message();

-- 9. LIVE VIDEO STREAMS & LIVE COMMENTS (Real-Time Broadcasting)
create table if not exists public.live_streams (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.profiles(id) on delete cascade,
  host_handle text not null default '@creator',
  host_name text not null default 'Creator',
  host_color text not null default '#2B3344',
  title text not null check (char_length(trim(title)) > 0 and char_length(title) <= 120),
  status text not null default 'live' check (status in ('live', 'ended')),
  viewer_count integer not null default 1 check (viewer_count >= 0),
  likes_count integer not null default 0 check (likes_count >= 0),
  started_at timestamptz not null default now(),
  ended_at timestamptz
);

create index if not exists live_streams_status_idx
  on public.live_streams (status, started_at desc);

alter table public.live_streams enable row level security;

drop policy if exists "Live streams are publicly readable" on public.live_streams;
create policy "Live streams are publicly readable"
  on public.live_streams for select
  using (true);

drop policy if exists "Authenticated users can start live streams" on public.live_streams;
create policy "Authenticated users can start live streams"
  on public.live_streams for insert
  to authenticated
  with check (auth.uid() = host_id);

drop policy if exists "Hosts can update or end live streams" on public.live_streams;
create policy "Hosts can update or end live streams"
  on public.live_streams for update
  to authenticated
  using (auth.uid() = host_id)
  with check (auth.uid() = host_id);

create table if not exists public.live_comments (
  id uuid primary key default gen_random_uuid(),
  stream_id uuid not null references public.live_streams(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  author_handle text not null default '@viewer',
  author_name text not null default 'Viewer',
  author_color text not null default '#2B3344',
  text text not null check (char_length(trim(text)) > 0 and char_length(text) <= 300),
  created_at timestamptz not null default now()
);

create index if not exists live_comments_stream_idx
  on public.live_comments (stream_id, created_at asc);

alter table public.live_comments enable row level security;

drop policy if exists "Live comments are publicly readable" on public.live_comments;
create policy "Live comments are publicly readable"
  on public.live_comments for select
  using (true);

drop policy if exists "Authenticated users can post live comments" on public.live_comments;
create policy "Authenticated users can post live comments"
  on public.live_comments for insert
  to authenticated
  with check (auth.uid() = user_id or user_id is null);

-- Enable Supabase Realtime publications safely
do $$
begin
  alter publication supabase_realtime add table public.videos;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.comments;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.likes;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.reposts;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.follows;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.direct_messages;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.notifications;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.live_streams;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.live_comments;
exception when duplicate_object then null;
end $$;

-- 10. STORAGE BUCKET FOR VIDEOS & VOICE NOTES
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'videos',
  'videos',
  true,
  104857600,
  array['video/mp4', 'video/webm', 'video/quicktime', 'audio/webm', 'audio/mp4', 'audio/ogg', 'audio/mpeg']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public video playback" on storage.objects;
create policy "Public video playback"
  on storage.objects for select
  using (bucket_id = 'videos');

drop policy if exists "Authenticated users upload to own folder" on storage.objects;
create policy "Authenticated users upload to own folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'videos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can delete own uploaded videos" on storage.objects;
create policy "Users can delete own uploaded videos"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'videos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
