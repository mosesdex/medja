-- Bind each sign-in code to the device that requested it.
--
-- request-code now returns a random 256-bit "challenge" ticket to the caller
-- (never emailed); verify-code needs that ticket plus the 6-digit code. Only a
-- hash of the ticket is stored. Consequences:
--   * a guess is tested against exactly one code, the one the ticket names,
--     and each code allows 5 tries. Brute force is bounded by how many codes
--     can be issued for an email (10 per hour) x 5 tries.
--   * a stranger without the owner's ticket cannot test guesses against the
--     owner's code, use up its tries, or cancel it.
--   * no global per-email lock is needed, so strangers cannot lock owners out.
--     A per (email, client) lock still stops one network hammering.
-- Replaces the 0021 functions.

alter table public.auth_codes add column if not exists challenge_hash text;
create unique index if not exists auth_codes_challenge_idx on public.auth_codes(challenge_hash);

drop function if exists public.auth_issue_code(text, text, text, int);
drop function if exists public.auth_check_code(text, text, text);
drop function if exists public.auth_locked(text, text);

-- True when this client has guessed wrong too often for this email.
create or replace function public.auth_client_locked(p_email text, p_client text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select count(*) >= 10 from auth_failures
  where email = p_email and client = p_client and at > now() - interval '60 minutes';
$$;

create or replace function public.auth_issue_code(
  p_email          text,
  p_code_hash      text,
  p_challenge_hash text,
  p_client         text,
  p_ttl_minutes    int
)
returns text
language plpgsql
security definer
set search_path = public
as $$
begin
  perform pg_advisory_xact_lock(hashtext('auth:' || p_email));

  if auth_client_locked(p_email, p_client) then
    return 'locked';
  end if;

  if (select count(*) from auth_codes
        where email = p_email and client = p_client
          and created_at > now() - interval '15 minutes') >= 5
     or (select count(*) from auth_codes
        where email = p_email and created_at > now() - interval '60 minutes') >= 10 then
    return 'rate_limited';
  end if;

  insert into auth_codes (email, code_hash, challenge_hash, client, expires_at)
  values (p_email, p_code_hash, p_challenge_hash, p_client,
          now() + make_interval(mins => p_ttl_minutes));

  return 'ok';
end;
$$;

create or replace function public.auth_check_code(
  p_email          text,
  p_challenge_hash text,
  p_code_hash      text,
  p_client         text
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row auth_codes%rowtype;
begin
  perform pg_advisory_xact_lock(hashtext('auth:' || p_email));

  if auth_client_locked(p_email, p_client) then
    return 'locked';
  end if;

  select * into v_row
  from auth_codes
  where challenge_hash = p_challenge_hash and email = p_email
  for update;

  if not found or v_row.consumed_at is not null or v_row.expires_at < now() then
    return 'expired';
  end if;
  if v_row.attempts >= 5 then
    return 'too_many';
  end if;

  -- Compares keyed hashes, never the code itself.
  if v_row.code_hash = p_code_hash then
    update auth_codes set consumed_at = now() where id = v_row.id;
    return 'ok';
  end if;

  update auth_codes set attempts = attempts + 1 where id = v_row.id;
  insert into auth_failures (email, client) values (p_email, p_client);
  return 'wrong';
end;
$$;

revoke all on function public.auth_client_locked(text, text) from public, anon, authenticated;
revoke all on function public.auth_issue_code(text, text, text, text, int) from public, anon, authenticated;
revoke all on function public.auth_check_code(text, text, text, text) from public, anon, authenticated;
grant execute on function public.auth_client_locked(text, text) to service_role;
grant execute on function public.auth_issue_code(text, text, text, text, int) to service_role;
grant execute on function public.auth_check_code(text, text, text, text) to service_role;
