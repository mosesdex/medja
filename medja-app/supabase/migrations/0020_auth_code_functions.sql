-- Atomic sign-in code handling.
--
-- Issuing and checking codes happen inside one transaction per call, holding a
-- per-email advisory lock, so parallel requests cannot slip past the attempt
-- cap or the send rate limit. Wrong guesses are also counted per email across
-- all codes, so requesting a fresh code does not reset the brute-force budget.
-- Only the server (service role) may call these.

create or replace function public.auth_issue_code(
  p_email          text,
  p_code_hash      text,
  p_ttl_minutes    int,
  p_max_per_window int,
  p_window_minutes int,
  p_max_failures   int,
  p_lockout_minutes int
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_failures int;
  v_recent   int;
begin
  perform pg_advisory_xact_lock(hashtext('auth:' || p_email));

  select coalesce(sum(attempts), 0) into v_failures
  from auth_codes
  where email = p_email and created_at > now() - make_interval(mins => p_lockout_minutes);
  if v_failures >= p_max_failures then
    return 'locked';
  end if;

  select count(*) into v_recent
  from auth_codes
  where email = p_email and created_at > now() - make_interval(mins => p_window_minutes);
  if v_recent >= p_max_per_window then
    return 'rate_limited';
  end if;

  -- Only the newest code is ever valid.
  update auth_codes set consumed_at = now()
  where email = p_email and consumed_at is null;

  insert into auth_codes (email, code_hash, expires_at)
  values (p_email, p_code_hash, now() + make_interval(mins => p_ttl_minutes));

  return 'ok';
end;
$$;

create or replace function public.auth_check_code(
  p_email          text,
  p_code_hash      text,
  p_max_attempts   int,
  p_max_failures   int,
  p_lockout_minutes int
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_failures int;
  v_row      auth_codes%rowtype;
begin
  perform pg_advisory_xact_lock(hashtext('auth:' || p_email));

  select coalesce(sum(attempts), 0) into v_failures
  from auth_codes
  where email = p_email and created_at > now() - make_interval(mins => p_lockout_minutes);
  if v_failures >= p_max_failures then
    return 'locked';
  end if;

  select * into v_row
  from auth_codes
  where email = p_email and consumed_at is null
  order by created_at desc
  limit 1
  for update;

  if not found or v_row.expires_at < now() then
    return 'expired';
  end if;
  if v_row.attempts >= p_max_attempts then
    return 'too_many';
  end if;

  -- Compares keyed hashes, never the code itself.
  if v_row.code_hash = p_code_hash then
    update auth_codes set consumed_at = now() where id = v_row.id;
    return 'ok';
  end if;

  update auth_codes set attempts = attempts + 1 where id = v_row.id;
  return 'wrong';
end;
$$;

revoke all on function public.auth_issue_code(text, text, int, int, int, int, int) from public, anon, authenticated;
revoke all on function public.auth_check_code(text, text, int, int, int) from public, anon, authenticated;
grant execute on function public.auth_issue_code(text, text, int, int, int, int, int) to service_role;
grant execute on function public.auth_check_code(text, text, int, int, int) to service_role;
