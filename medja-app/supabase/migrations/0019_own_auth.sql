-- Medja-owned sign-in (email + 6-digit code, delivered by DexMail).
--
-- Replaces Supabase Auth (GoTrue). Users live in public.app_users; the Next.js
-- server issues its own JWTs (sub = app_users.id, role = authenticated) signed
-- with the same JWT secret PostgREST verifies, so auth.uid() and every RLS
-- policy keep working unchanged.

create table if not exists public.app_users (
  id            uuid primary key default gen_random_uuid(),
  email         text not null unique check (email = lower(email)),
  created_at    timestamptz not null default now(),
  last_login_at timestamptz
);

-- One row per code sent. Only a hash of the code is stored.
create table if not exists public.auth_codes (
  id          uuid primary key default gen_random_uuid(),
  email       text not null,
  code_hash   text not null,
  attempts    int not null default 0,
  expires_at  timestamptz not null,
  consumed_at timestamptz,
  created_at  timestamptz not null default now()
);
create index if not exists auth_codes_email_idx on public.auth_codes(email, created_at desc);

-- Server-only tables: RLS on with no policies, so only the service role reads them.
alter table public.app_users  enable row level security;
alter table public.auth_codes enable row level security;

-- Carry existing Supabase Auth users over with the same ids, so memberships,
-- staff links and all company data stay attached to the same people.
do $$
begin
  if to_regclass('auth.users') is not null then
    insert into public.app_users (id, email, created_at, last_login_at)
    select id, lower(email), created_at, last_sign_in_at
    from auth.users
    where email is not null
    on conflict do nothing;
  end if;
end $$;

-- Point user references at app_users instead of auth.users.
alter table public.members drop constraint if exists members_user_id_fkey;
alter table public.members
  add constraint members_user_id_fkey
  foreign key (user_id) references public.app_users(id) on delete cascade;

alter table public.staff_profiles drop constraint if exists staff_profiles_user_id_fkey;
alter table public.staff_profiles
  add constraint staff_profiles_user_id_fkey
  foreign key (user_id) references public.app_users(id) on delete set null;
