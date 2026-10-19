-- Attendance integrity: the database decides who checked in or out.
--
-- job_events.staff_id used to be whatever the client sent, so a cleaner could
-- record a check-in for a colleague. This trigger overwrites it with the
-- caller's own staff profile (null when the caller has none, e.g. an owner
-- checking in on site). Service-role and SQL inserts (auth.uid() null) keep
-- the value they provide, so seeds and back-office fixes still work.

create or replace function public.job_events_set_staff()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null then
    select id into new.staff_id
    from staff_profiles
    where user_id = auth.uid() and company_id = new.company_id
    limit 1;
  end if;
  return new;
end;
$$;

drop trigger if exists job_events_set_staff on public.job_events;
create trigger job_events_set_staff
  before insert on public.job_events
  for each row execute function public.job_events_set_staff();
