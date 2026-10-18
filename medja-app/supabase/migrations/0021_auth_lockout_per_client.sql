-- Sign-in lockout scoped to (email, client) instead of email alone.
--
-- 0020 locked an email after 10 wrong guesses from anywhere, so a stranger
-- could lock a real owner out on purpose, and could also cancel the owner's
-- emailed code by requesting new ones. Now:
--   * wrong guesses are logged per (email, client network) in auth_failures;
--     10 per hour locks that pair only. A much higher per-email backstop
--     (50 per hour) still caps distributed guessing.
--   * code requests are limited per (email, client) and, more loosely, per email.
--   * a new code only cancels earlier codes requested from the same client,
--     so a stranger cannot cancel the code sent to the owner.
--   * a guess is checked against every live code for the email; a wrong guess
--     only uses up tries on codes requested from the same client (5 per code),
--     so a stranger cannot burn the owner's code. Guessing from other clients
--     is capped by the lockout above.
-- "client" is the caller's IP as seen by the reverse proxy (see lib/session.ts).

alter table public.auth_codes add column if not exists client text not null default '';

create table if not exists public.auth_failures (
  id     bigint generated always as identity primary key,
  email  text not null,
  client text not null,
  at     timestamptz not null default now()
);
create index if not exists auth_failures_email_idx on public.auth_failures(email, at desc);
alter table public.auth_failures enable row level security;

drop function if exists public.auth_issue_code(text, text, int, int, int, int, int);
drop function if exists public.auth_check_code(text, text, int, int, int);

-- True when this client (or, past the backstop, everyone) has guessed wrong too often.
create or replace function public.auth_locked(p_email text, p_client text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    (select count(*) from auth_failures
      where email = p_email and client = p_client and at > now() - interval '60 minutes') >= 10
    or
    (select count(*) from auth_failures
      where email = p_email and at > now() - interval '60 minutes') >= 50;
$$;

create or replace function public.auth_issue_code(
  p_email       text,
  p_code_hash   text,
  p_client      text,
  p_ttl_minutes int
)
returns text
language plpgsql
security definer
set search_path = public
as $$
begin
  perform pg_advisory_xact_lock(hashtext('auth:' || p_email));

  if auth_locked(p_email, p_client) then
    return 'locked';
  end if;

  if (select count(*) from auth_codes
        where email = p_email and client = p_client
          and created_at > now() - interval '15 minutes') >= 5
     or (select count(*) from auth_codes
        where email = p_email and created_at > now() - interval '15 minutes') >= 15 then
    return 'rate_limited';
  end if;

  -- Only cancels this client's own earlier codes.
  update auth_codes set consumed_at = now()
  where email = p_email and client = p_client and consumed_at is null;

  insert into auth_codes (email, code_hash, client, expires_at)
  values (p_email, p_code_hash, p_client, now() + make_interval(mins => p_ttl_minutes));

  return 'ok';
end;
$$;

create or replace function public.auth_check_code(
  p_email     text,
  p_code_hash text,
  p_client    text
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  perform pg_advisory_xact_lock(hashtext('auth:' || p_email));

  if auth_locked(p_email, p_client) then
    return 'locked';
  end if;

  if not exists (
    select 1 from auth_codes
    where email = p_email and consumed_at is null and expires_at > now() and attempts < 5
  ) then
    return 'expired';
  end if;

  -- Compares keyed hashes, never the code itself.
  select id into v_id
  from auth_codes
  where email = p_email and consumed_at is null and expires_at > now() and attempts < 5
    and code_hash = p_code_hash
  for update;

  if found then
    update auth_codes set consumed_at = now() where id = v_id;
    return 'ok';
  end if;

  -- Only this client's own codes lose a try, so a stranger's guesses can't
  -- burn the code emailed to the owner. Cross-client guessing is capped by
  -- auth_locked (10/hour per client, 50/hour per email).
  update auth_codes set attempts = attempts + 1
  where email = p_email and client = p_client
    and consumed_at is null and expires_at > now() and attempts < 5;
  insert into auth_failures (email, client) values (p_email, p_client);
  return 'wrong';
end;
$$;

revoke all on function public.auth_locked(text, text) from public, anon, authenticated;
revoke all on function public.auth_issue_code(text, text, text, int) from public, anon, authenticated;
revoke all on function public.auth_check_code(text, text, text) from public, anon, authenticated;
grant execute on function public.auth_locked(text, text) to service_role;
grant execute on function public.auth_issue_code(text, text, text, int) to service_role;
grant execute on function public.auth_check_code(text, text, text) to service_role;
