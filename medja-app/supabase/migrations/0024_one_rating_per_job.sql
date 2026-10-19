-- One rating per job, and only for finished jobs.
--
-- submit_rating (0016) inserted a new row on every submit, so anyone holding a
-- job's rating link could post it again and again and skew the averages in
-- Reports and on staff profiles. It also accepted ratings for jobs that hadn't
-- happened yet. Now a resubmit updates the client's existing rating instead.

-- Keep the most recent rating where a job already has several.
delete from public.ratings r
using public.ratings newer
where r.job_id is not null
  and newer.job_id = r.job_id
  and (newer.created_at, newer.id) > (r.created_at, r.id);

create unique index if not exists ratings_job_unique on public.ratings(job_id);

create or replace function public.submit_rating(
  p_job_id uuid,
  p_stars  int,
  p_comment text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_company uuid;
  v_status  text;
  v_staff   uuid;
begin
  if p_stars < 1 or p_stars > 5 then
    raise exception 'stars must be 1-5';
  end if;

  select company_id, status into v_company, v_status from public.jobs where id = p_job_id;
  if v_company is null then raise exception 'unknown job'; end if;
  if v_status not in ('done', 'invoiced', 'paid') then
    raise exception 'job not finished';
  end if;

  -- attribute to the first assigned staff member, if any
  select staff_id into v_staff
  from public.job_assignments where job_id = p_job_id limit 1;

  insert into public.ratings (company_id, job_id, staff_id, stars, comment)
  values (v_company, p_job_id, v_staff, p_stars, nullif(trim(p_comment), ''))
  on conflict (job_id) do update
    set stars = excluded.stars,
        comment = excluded.comment,
        created_at = now();
end;
$$;
grant execute on function public.submit_rating(uuid, int, text) to anon, authenticated;
