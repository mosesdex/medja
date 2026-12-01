-- Cleaners see only what their screens need.
--
-- Until now almost every table had a "*_all" policy granting every member of
-- a company (company_id = auth_company_id()) full access, whatever their role.
-- The cleaner screens hid prices and money, but a cleaner's own login could
-- still read all 50 jobs with value_kobo, every client, invoice, payment,
-- quote, expense, payroll run and colleague's pay straight from the API.
--
-- After this migration:
--   * Owners, supervisors and accountants ("managers") keep exactly the access
--     they had: the same company-wide policies, now limited to those roles.
--   * Cleaners get no access to the jobs table at all. They read their
--     assigned jobs through the public.my_jobs view, which has no price
--     column, and move a job along (check in, finish) through
--     public.cleaner_set_job_status(), which only changes status.
--   * Cleaners can read: the clients and sites of their assigned jobs, those
--     jobs' checklists (and tick items), photos and their own check-ins, their
--     own staff profile, assignments and payroll items, and their own member
--     row. Nothing from invoices, payments, quotes, expenses, contracts,
--     payroll runs, teams, ratings or billing.
--   * Cleaner writes stay as before: check-in/out events, job photos (table and
--     storage) and cash payments, but only against jobs assigned to them.

-- ---------------------------------------------------------------------------
-- Helpers. SECURITY DEFINER so policies can use them without recursing
-- through the RLS of the tables they read.
-- ---------------------------------------------------------------------------

-- Owner, supervisor or accountant of the caller's company.
create or replace function public.auth_is_manager()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select role in ('owner', 'supervisor', 'accountant')
       from public.members where user_id = auth.uid() limit 1),
    false);
$$;

-- The caller's own staff profile ids in their company (usually one).
create or replace function public.auth_staff_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select id from public.staff_profiles
  where user_id = auth.uid() and company_id = public.auth_company_id();
$$;

-- Is the caller assigned (through their staff profile) to this job?
create or replace function public.auth_assigned_to_job(p_job uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.job_assignments a
    join public.staff_profiles s on s.id = a.staff_id
    where a.job_id = p_job
      and s.user_id = auth.uid()
      and a.company_id = public.auth_company_id()
  );
$$;

-- Same, for a storage path segment (text). Non-uuid text is simply "no".
create or replace function public.auth_assigned_to_job_path(p_job text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case
    when p_job ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then public.auth_assigned_to_job(p_job::uuid)
    else false
  end;
$$;

-- Does the caller have an assigned job for this client / site?
create or replace function public.auth_assigned_to_client(p_client uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.jobs j
    join public.job_assignments a on a.job_id = j.id
    join public.staff_profiles s on s.id = a.staff_id
    where j.client_id = p_client
      and s.user_id = auth.uid()
      and j.company_id = public.auth_company_id()
  );
$$;

create or replace function public.auth_assigned_to_site(p_site uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.jobs j
    join public.job_assignments a on a.job_id = j.id
    join public.staff_profiles s on s.id = a.staff_id
    where j.site_id = p_site
      and s.user_id = auth.uid()
      and j.company_id = public.auth_company_id()
  );
$$;

-- anon needs execute too: the policies below apply to every role, and a
-- signed-out request must get "no rows", not a permission error. For anon
-- auth.uid() is null, so every helper answers false / nothing.
grant execute on function public.auth_is_manager()               to anon, authenticated;
grant execute on function public.auth_staff_ids()                to anon, authenticated;
grant execute on function public.auth_assigned_to_job(uuid)      to anon, authenticated;
grant execute on function public.auth_assigned_to_job_path(text) to anon, authenticated;
grant execute on function public.auth_assigned_to_client(uuid)   to anon, authenticated;
grant execute on function public.auth_assigned_to_site(uuid)     to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Company-wide "*_all" policies now also require a manager. Policy names are
-- unchanged so later migrations can still find them. Cleaner access to some
-- of these tables is added back, narrowly, further down.
-- ---------------------------------------------------------------------------
do $$
declare
  r record;
begin
  for r in
    select * from (values
      ('quote_templates',     'quote_templates_all'),
      ('quotes',              'quotes_all'),
      ('quote_lines',         'quote_lines_all'),
      ('invoice_counters',    'invoice_counters_all'),
      ('invoices',            'invoices_all'),
      ('invoice_lines',       'invoice_lines_all'),
      ('contracts',           'contracts_all'),
      ('expenses',            'expenses_all'),
      ('subscriptions',       'subscriptions_all'),
      ('payroll_runs',        'payroll_runs_all'),
      ('payroll_items',       'payroll_items_all'),
      ('teams',               'teams_all'),
      ('clients',             'clients_all'),
      ('client_sites',        'client_sites_all'),
      ('jobs',                'jobs_all'),
      ('job_checklist_items', 'checklist_all'),
      ('job_assignments',     'assignments_all'),
      ('staff_profiles',      'staff_all')
    ) as t(tbl, pol)
  loop
    execute format('drop policy if exists %I on public.%I', r.pol, r.tbl);
    execute format(
      'create policy %I on public.%I for all '
      'using (company_id = public.auth_company_id() and public.auth_is_manager()) '
      'with check (company_id = public.auth_company_id() and public.auth_is_manager())',
      r.pol, r.tbl);
  end loop;
end;
$$;

drop policy if exists team_members_all on public.team_members;
create policy team_members_all on public.team_members
  for all using (
    public.auth_is_manager()
    and exists (select 1 from public.teams t
                where t.id = team_id and t.company_id = public.auth_company_id())
  )
  with check (
    public.auth_is_manager()
    and exists (select 1 from public.teams t
                where t.id = team_id and t.company_id = public.auth_company_id())
  );

drop policy if exists ratings_select on public.ratings;
create policy ratings_select on public.ratings
  for select using (company_id = public.auth_company_id() and public.auth_is_manager());

-- Payments: managers read and correct; a cleaner may still log cash against a
-- job assigned to them, but can't read any payment back.
drop policy if exists payments_select on public.payments;
create policy payments_select on public.payments
  for select using (company_id = public.auth_company_id() and public.auth_is_manager());

drop policy if exists payments_update on public.payments;
create policy payments_update on public.payments
  for update using (company_id = public.auth_company_id() and public.auth_is_manager())
  with check (company_id = public.auth_company_id() and public.auth_is_manager());

drop policy if exists payments_insert on public.payments;
create policy payments_insert on public.payments
  for insert with check (
    company_id = public.auth_company_id()
    and (public.auth_is_manager() or public.auth_assigned_to_job(job_id))
  );

-- ---------------------------------------------------------------------------
-- Members: a cleaner sees only their own membership row.
-- ---------------------------------------------------------------------------
drop policy if exists members_select on public.members;
create policy members_select on public.members
  for select using (
    company_id = public.auth_company_id()
    and (public.auth_is_manager() or user_id = auth.uid())
  );

-- ---------------------------------------------------------------------------
-- Jobs: no direct cleaner access. They read public.my_jobs (below) and change
-- status through public.cleaner_set_job_status().
-- ---------------------------------------------------------------------------
drop policy if exists jobs_select_assigned on public.jobs;
drop policy if exists jobs_update_assigned on public.jobs;

-- The caller's assigned jobs, without the price. Runs with the view owner's
-- rights (bypassing jobs RLS), so the assignment filter below is what limits
-- the rows; security_barrier stops caller filters running before it.
create or replace view public.my_jobs
with (security_barrier = true)
as
  select j.id, j.company_id, j.client_id, j.site_id, j.type, j.status,
         j.scheduled_at, j.notes, j.created_at
  from public.jobs j
  where j.company_id = public.auth_company_id()
    and exists (
      select 1
      from public.job_assignments a
      join public.staff_profiles s on s.id = a.staff_id
      where a.job_id = j.id and s.user_id = auth.uid()
    );

-- Read-only. anon may query it too and simply gets no rows (no auth.uid()).
revoke all on public.my_jobs from public, anon, authenticated;
grant select on public.my_jobs to anon, authenticated;

-- A cleaner moves their own job forward: en route, in progress, done.
-- Finished, invoiced or paid jobs are never moved back.
create or replace function public.cleaner_set_job_status(p_job uuid, p_status public.job_status)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.auth_assigned_to_job(p_job) then
    raise exception 'You are not assigned to this job.' using errcode = '42501';
  end if;
  if p_status not in ('en_route', 'in_progress', 'done') then
    raise exception 'Cleaners can only set a job en route, in progress or done.' using errcode = '22023';
  end if;
  update public.jobs
     set status = p_status
   where id = p_job
     and company_id = public.auth_company_id()
     and status in ('booked', 'en_route', 'in_progress');
end;
$$;

revoke execute on function public.cleaner_set_job_status(uuid, public.job_status) from public, anon;
grant execute on function public.cleaner_set_job_status(uuid, public.job_status) to authenticated;

-- ---------------------------------------------------------------------------
-- Checklists: a cleaner reads their assigned jobs' items and ticks them.
-- (Previously "for all", which also let them add or delete items.)
-- ---------------------------------------------------------------------------
drop policy if exists checklist_assigned on public.job_checklist_items;

drop policy if exists checklist_select_assigned on public.job_checklist_items;
create policy checklist_select_assigned on public.job_checklist_items
  for select using (
    company_id = public.auth_company_id() and public.auth_assigned_to_job(job_id)
  );

drop policy if exists checklist_update_assigned on public.job_checklist_items;
create policy checklist_update_assigned on public.job_checklist_items
  for update using (
    company_id = public.auth_company_id() and public.auth_assigned_to_job(job_id)
  )
  with check (
    company_id = public.auth_company_id() and public.auth_assigned_to_job(job_id)
  );

-- Cleaners may only tick or untick; label, order and job stay as the manager set.
create or replace function public.checklist_cleaner_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.auth_is_manager()
     and (to_jsonb(new) - 'done') is distinct from (to_jsonb(old) - 'done') then
    raise exception 'Cleaners can only tick checklist items.' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists checklist_cleaner_guard on public.job_checklist_items;
create trigger checklist_cleaner_guard
  before update on public.job_checklist_items
  for each row execute function public.checklist_cleaner_guard();

-- ---------------------------------------------------------------------------
-- Clients and sites: a cleaner reads those of their assigned jobs (name,
-- phone, address, access note), for the job screen.
-- ---------------------------------------------------------------------------
drop policy if exists clients_select_assigned on public.clients;
create policy clients_select_assigned on public.clients
  for select using (
    company_id = public.auth_company_id() and public.auth_assigned_to_client(id)
  );

drop policy if exists client_sites_select_assigned on public.client_sites;
create policy client_sites_select_assigned on public.client_sites
  for select using (
    company_id = public.auth_company_id() and public.auth_assigned_to_site(id)
  );

-- ---------------------------------------------------------------------------
-- Staff, assignments, payroll: a cleaner reads only their own.
-- ---------------------------------------------------------------------------
drop policy if exists staff_select_own on public.staff_profiles;
create policy staff_select_own on public.staff_profiles
  for select using (
    company_id = public.auth_company_id() and user_id = auth.uid()
  );

drop policy if exists assignments_select_own on public.job_assignments;
create policy assignments_select_own on public.job_assignments
  for select using (
    company_id = public.auth_company_id()
    and staff_id in (select public.auth_staff_ids())
  );

drop policy if exists payroll_items_select_own on public.payroll_items;
create policy payroll_items_select_own on public.payroll_items
  for select using (
    company_id = public.auth_company_id()
    and staff_id in (select public.auth_staff_ids())
  );

-- ---------------------------------------------------------------------------
-- Check-in/out events: managers see the company's; a cleaner sees their own
-- and records events only on jobs assigned to them (the 0023 trigger still
-- stamps staff_id from the caller).
-- ---------------------------------------------------------------------------
drop policy if exists job_events_select on public.job_events;
create policy job_events_select on public.job_events
  for select using (
    company_id = public.auth_company_id()
    and (public.auth_is_manager() or staff_id in (select public.auth_staff_ids()))
  );

drop policy if exists job_events_insert on public.job_events;
create policy job_events_insert on public.job_events
  for insert with check (
    company_id = public.auth_company_id()
    and (public.auth_is_manager() or public.auth_assigned_to_job(job_id))
  );

-- ---------------------------------------------------------------------------
-- Job photos: managers see all; a cleaner sees and adds photos on their jobs.
-- ---------------------------------------------------------------------------
drop policy if exists job_photos_select on public.job_photos;
create policy job_photos_select on public.job_photos
  for select using (
    company_id = public.auth_company_id()
    and (public.auth_is_manager() or public.auth_assigned_to_job(job_id))
  );

drop policy if exists job_photos_insert on public.job_photos;
create policy job_photos_insert on public.job_photos
  for insert with check (
    company_id = public.auth_company_id()
    and (public.auth_is_manager() or public.auth_assigned_to_job(job_id))
  );

-- ---------------------------------------------------------------------------
-- Storage. Paths are <company_id>/<job_id or staff_id>/<file>.
-- job-photos: managers as before; cleaners read and upload in their assigned
-- jobs' folders only; only managers delete.
-- staff-docs (NIN scans, guarantor IDs): managers only.
-- ---------------------------------------------------------------------------
drop policy if exists "job_photos_company_read" on storage.objects;
create policy "job_photos_company_read" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'job-photos'
    and (storage.foldername(name))[1] = public.auth_company_id()::text
    and (public.auth_is_manager()
         or public.auth_assigned_to_job_path((storage.foldername(name))[2]))
  );

drop policy if exists "job_photos_company_write" on storage.objects;
create policy "job_photos_company_write" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'job-photos'
    and (storage.foldername(name))[1] = public.auth_company_id()::text
    and (public.auth_is_manager()
         or public.auth_assigned_to_job_path((storage.foldername(name))[2]))
  );

drop policy if exists "job_photos_company_delete" on storage.objects;
create policy "job_photos_company_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'job-photos'
    and (storage.foldername(name))[1] = public.auth_company_id()::text
    and public.auth_is_manager()
  );

drop policy if exists "staff_docs_company_read" on storage.objects;
create policy "staff_docs_company_read" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'staff-docs'
    and (storage.foldername(name))[1] = public.auth_company_id()::text
    and public.auth_is_manager()
  );

drop policy if exists "staff_docs_company_write" on storage.objects;
create policy "staff_docs_company_write" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'staff-docs'
    and (storage.foldername(name))[1] = public.auth_company_id()::text
    and public.auth_is_manager()
  );

drop policy if exists "staff_docs_company_update" on storage.objects;
create policy "staff_docs_company_update" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'staff-docs'
    and (storage.foldername(name))[1] = public.auth_company_id()::text
    and public.auth_is_manager()
  );

drop policy if exists "staff_docs_company_delete" on storage.objects;
create policy "staff_docs_company_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'staff-docs'
    and (storage.foldername(name))[1] = public.auth_company_id()::text
    and public.auth_is_manager()
  );
