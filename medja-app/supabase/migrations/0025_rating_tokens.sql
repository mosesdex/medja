-- Secret rating links.
--
-- Until now /rate/<job id> was the rating link, and submit_rating/job_for_rating
-- took the job's UUID. Staff can see job ids, so someone other than the client
-- could rate a job first (ratings are write-once since 0024). Now the link
-- carries a per-job secret token that only the person sending the WhatsApp
-- completion message gets. The app server derives it (HMAC of the job id with
-- a server secret) and stores only its SHA-256 here; the public RPCs look jobs
-- up by that hash and no longer accept a job id at all.
--
-- The hash lives in its own table, not on jobs: cleaners may update their
-- assigned job rows, and must not be able to plant a token they know.

create table if not exists public.job_rating_tokens (
  job_id     uuid primary key references public.jobs(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  token_hash text not null unique,
  created_at timestamptz not null default now()
);

alter table public.job_rating_tokens enable row level security;

-- Only owners and supervisors of the job's company create or read links.
create policy rating_tokens_manage on public.job_rating_tokens
  for all
  using (company_id = public.auth_company_id() and public.auth_role() in ('owner', 'supervisor'))
  with check (
    company_id = public.auth_company_id()
    and public.auth_role() in ('owner', 'supervisor')
    -- Qualified on purpose: bare company_id here would mean j.company_id.
    and exists (
      select 1 from public.jobs j
      where j.id = job_rating_tokens.job_id
        and j.company_id = job_rating_tokens.company_id
    )
  );

drop function if exists public.submit_rating(uuid, int, text);
drop function if exists public.job_for_rating(uuid);

create or replace function public.submit_rating(
  p_token  text,
  p_stars  int,
  p_comment text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_job     uuid;
  v_company uuid;
  v_status  text;
  v_staff   uuid;
begin
  if p_stars < 1 or p_stars > 5 then
    raise exception 'stars must be 1-5';
  end if;

  select j.id, j.company_id, j.status into v_job, v_company, v_status
  from public.job_rating_tokens t
  join public.jobs j on j.id = t.job_id
  where t.token_hash = encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex');
  if v_job is null then raise exception 'unknown job'; end if;
  if v_status not in ('done', 'invoiced', 'paid') then
    raise exception 'job not finished';
  end if;

  -- attribute to the first assigned staff member, if any
  select staff_id into v_staff
  from public.job_assignments where job_id = v_job limit 1;

  insert into public.ratings (company_id, job_id, staff_id, stars, comment)
  values (v_company, v_job, v_staff, p_stars, nullif(trim(p_comment), ''))
  on conflict (job_id) do nothing;
  if not found then raise exception 'already rated'; end if;
end;
$$;
grant execute on function public.submit_rating(text, int, text) to anon, authenticated;

-- Minimal public read for the rating page header: the client's name, and
-- whether this job has already been rated (so the page can say so up front).
create or replace function public.job_for_rating(p_token text)
returns table (client_name text, already_rated boolean)
language sql
stable
security definer
set search_path = public
as $$
  select c.name,
         exists (select 1 from public.ratings r where r.job_id = j.id)
  from public.job_rating_tokens t
  join public.jobs j on j.id = t.job_id
  join public.clients c on c.id = j.client_id
  where t.token_hash = encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex');
$$;
grant execute on function public.job_for_rating(text) to anon, authenticated;
