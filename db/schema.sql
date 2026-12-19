create extension if not exists pgcrypto;

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  handle text not null unique,
  display_name text not null default '',
  bio text not null default '',
  email text unique,
  phone text unique,
  font_letter text not null default 'b',
  font_size text not null default '38',
  font_variant text not null default 'utf',
  created_at timestamptz not null default now()
);

create table if not exists otps (
  id uuid primary key default gen_random_uuid(),
  identifier text not null,
  code_hash text not null,
  attempts int not null default 0,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists otps_identifier_idx on otps (identifier, created_at desc);

create table if not exists sessions (
  token_hash text primary key,
  user_id uuid not null references users(id) on delete cascade,
  user_agent text,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists sessions_user_idx on sessions (user_id);

create table if not exists posts (
  id bigserial primary key,
  user_id uuid not null references users(id) on delete cascade,
  body text not null check (char_length(body) <= 500),
  created_at timestamptz not null default now()
);
create index if not exists posts_user_idx on posts (user_id, id desc);

create table if not exists follows (
  follower_id uuid not null references users(id) on delete cascade,
  followee_id uuid not null references users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);
create index if not exists follows_followee_idx on follows (followee_id);

-- new accounts start with font xh (existing accounts keep their saved choice)
alter table users alter column font_letter set default 'h';

-- posts may have only photos (empty text): relax the old "at least 1 char" check
alter table posts drop constraint if exists posts_body_check;
alter table posts add constraint posts_body_check check (char_length(body) <= 500);

-- photos (jpg/png, compressed in the browser first). bytes live in the database.
create table if not exists images (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  post_id bigint references posts(id) on delete cascade,
  position smallint not null default 0,
  mime text not null,
  width int,
  height int,
  bytes bytea not null,
  created_at timestamptz not null default now()
);
create index if not exists images_post_idx on images (post_id);
create index if not exists images_user_idx on images (user_id, created_at desc);
