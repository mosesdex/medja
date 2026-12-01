-- Local demo data: a Lagos cleaning company with ~2 months of history.
--
-- Loaded automatically by `supabase db reset` (config.toml [db.seed]); never
-- runs against a hosted database. Safe to re-run: it only fills a company
-- that has no clients yet.
--
-- Sign in locally with the 6-digit code flow (codes print in the dev log):
--   owner@medja.test    — owner view (dashboard, jobs, money, staff, clients)
--   cleaner@medja.test  — cleaner view (My Jobs / My Pay), linked to Chidinma
--   More test accounts (every role and scenario) are listed at the end of this file.
-- All money is in kobo (₦1 = 100 kobo).

do $$
declare
  v_owner    uuid;
  v_cleaner  uuid;
  v_company  uuid;
  v_client   uuid;
  v_site     uuid;
  v_job      uuid;
  v_inv      uuid;
  v_quote    uuid;
  v_run      uuid;
  v_team_a   uuid;
  v_team_b   uuid;
  v_seq      int := 1;
  v_when     timestamptz;
  v_status   job_status;
  v_value    bigint;
  v_type     job_type;
  v_staff    uuid;
  v_inv_stat text;
  i          int;
  r          record;
  client_ids uuid[] := '{}';
  site_ids   uuid[] := '{}';
  client_types job_type[] := '{}';
  staff_ids  uuid[] := '{}';
begin
  -- Accounts -----------------------------------------------------------------
  insert into app_users (email) values ('owner@medja.test') on conflict (email) do nothing;
  insert into app_users (email) values ('cleaner@medja.test') on conflict (email) do nothing;
  select id into v_owner from app_users where email = 'owner@medja.test';
  select id into v_cleaner from app_users where email = 'cleaner@medja.test';

  select company_id into v_company from members where user_id = v_owner;
  if v_company is null then
    insert into companies (name, city, service_types)
    values ('Sparkle Lagos Cleaning', 'Lagos', '{residential,commercial,post_construction}')
    returning id into v_company;
    insert into members (user_id, company_id, role, name)
    values (v_owner, v_company, 'owner', 'Ada Okonkwo');
  end if;

  if exists (select 1 from clients where company_id = v_company) then
    raise notice 'Demo data skipped: company already has clients.';
    return;
  end if;

  update companies set name = 'Sparkle Lagos Cleaning', city = 'Lagos' where id = v_company;
  update members set name = 'Ada Okonkwo' where user_id = v_owner and company_id = v_company;

  -- Quote templates (price floors) -------------------------------------------
  insert into quote_templates (company_id, label, floor_kobo, position) values
    (v_company, '2-bed flat — standard clean', 2500000, 0),
    (v_company, '4-bed duplex — deep clean', 7500000, 1),
    (v_company, 'Office — per visit (up to 20 desks)', 4500000, 2),
    (v_company, 'Post-construction — per flat', 12000000, 3)
  on conflict do nothing;

  -- Clients + sites ----------------------------------------------------------
  for r in
    select * from (values
      ('Mrs. Adebayo',          '08031234567', 'residential', 'Lekki home',     '12 Admiralty Way, Lekki Phase 1',  'Gateman: Sunday, call on arrival', 'residential'),
      ('Halogen HQ',            '08039998877', 'commercial',  'VI office',      '5 Adeola Odeku, Victoria Island',  'Report to facilities desk',       'commercial'),
      ('Emerald Court (Dev.)',  '08025556644', 'developer',   'Ikeja site',     '18 Isaac John, Ikeja GRA',         'New build, 6 flats',              'post_construction'),
      ('Mr. Eze',               '08127773311', 'residential', 'Yaba flat',      '3 Herbert Macaulay, Yaba',         null,                              'residential'),
      ('Dr. & Mrs. Bello',      '08056667788', 'residential', 'Ikoyi duplex',   '7 Bourdillon Rd, Ikoyi',           'Two dogs — keep gate shut',       'residential'),
      ('Kuda Co-work Surulere', '09011223344', 'commercial',  'Surulere hub',   '41 Adeniran Ogunsanya, Surulere',  'Clean after 6pm only',            'commercial'),
      ('Mrs. Nwosu',            '08174445566', 'residential', 'Ajah terrace',   '9 Abraham Adesanya, Ajah',         null,                              'residential'),
      ('Palmview Estates',      '08099990011', 'developer',   'Magodo block C', '2 CMD Road, Magodo Phase 2',       'Site manager: Mr. Lawal',         'post_construction')
    ) as t(name, phone, kind, label, address, note, jtype)
  loop
    insert into clients (company_id, name, phone, kind)
    values (v_company, r.name, r.phone, r.kind) returning id into v_client;
    insert into client_sites (company_id, client_id, label, address, access_note)
    values (v_company, v_client, r.label, r.address, r.note) returning id into v_site;
    client_ids := client_ids || v_client;
    site_ids := site_ids || v_site;
    client_types := client_types || r.jtype::job_type;
  end loop;

  update clients set notes = 'Prefers Friday mornings. Pays by transfer.'
  where company_id = v_company and name = 'Mrs. Adebayo';

  -- Staff + teams ------------------------------------------------------------
  for r in
    select * from (values
      ('Chidinma Okafor',  '08030000101', 'Team A lead', 'vetted',      '12345678901', 'Emeka Okafor',   '08030000001', 'cleared 2026-02', 450000),
      ('Blessing Adeyemi', '08030000102', 'Cleaner',     'vetted',      '22345678902', 'Tunde Adeyemi',  '08030000002', 'cleared 2026-03', 400000),
      ('Musa Ibrahim',     '08030000103', 'Team B lead', 'vetted',      '32345678903', 'Aisha Ibrahim',  '08030000003', 'cleared 2026-01', 450000),
      ('Grace Etim',       '08030000104', 'Cleaner',     'vetted',      '42345678904', 'Effiong Etim',   '08030000004', 'cleared 2026-04', 400000),
      ('Tolu Ajayi',       '08030000105', 'Cleaner',     'in_progress', '52345678905', 'Kemi Ajayi',     '08030000005', null,              380000),
      ('Funke Balogun',    '08030000106', 'New hire',    'pending',     null,          null,             null,          null,              350000)
    ) as t(name, phone, title, vet, nin, g_name, g_phone, bg, pay)
  loop
    insert into staff_profiles (company_id, name, phone, role_title, vetting_status, nin,
                                guarantor_name, guarantor_phone, background_check, pay_kobo, pay_basis)
    values (v_company, r.name, r.phone, r.title, r.vet::vetting_status, r.nin,
            r.g_name, r.g_phone, r.bg, r.pay, 'per_job')
    returning id into v_staff;
    staff_ids := staff_ids || v_staff;
  end loop;

  -- The cleaner login is Chidinma.
  update staff_profiles set user_id = v_cleaner where id = staff_ids[1];
  insert into members (user_id, company_id, role, name)
  values (v_cleaner, v_company, 'cleaner', 'Chidinma Okafor')
  on conflict do nothing;

  insert into teams (company_id, name) values (v_company, 'Team A') returning id into v_team_a;
  insert into teams (company_id, name) values (v_company, 'Team B') returning id into v_team_b;
  insert into team_members (team_id, staff_id) values
    (v_team_a, staff_ids[1]), (v_team_a, staff_ids[2]), (v_team_a, staff_ids[5]),
    (v_team_b, staff_ids[3]), (v_team_b, staff_ids[4]), (v_team_b, staff_ids[6]);

  -- Recurring contracts ------------------------------------------------------
  insert into contracts (company_id, client_id, site_id, title, weekdays, time_of_day, monthly_kobo, billing_day, active)
  values
    (v_company, client_ids[2], site_ids[2], 'Daily office clean (Mon–Fri)', '{1,2,3,4,5}', '07:00', 18000000, 1, true),
    (v_company, client_ids[6], site_ids[6], 'Evening co-work clean (Mon/Wed/Fri)', '{1,3,5}', '18:30', 9600000, 5, true);

  -- Jobs: ~2 months back, today, and next week --------------------------------
  -- 40 past jobs (every ~1.5 days), 3 today, 7 upcoming.
  for i in 1..50 loop
    if i <= 40 then
      v_when := date_trunc('day', now()) - make_interval(days => (62 - (i * 3) / 2)) + make_interval(hours => 8 + (i % 4) * 2);
      v_status := case when i % 9 = 0 then 'invoiced' when i % 5 = 0 then 'done' else 'paid' end;
    elsif i <= 43 then
      v_when := date_trunc('day', now()) + make_interval(hours => 8 + (i - 41) * 3);
      v_status := case i when 41 then 'in_progress' when 42 then 'en_route' else 'booked' end;
    else
      v_when := date_trunc('day', now()) + make_interval(days => i - 43) + make_interval(hours => 9 + (i % 3) * 2);
      v_status := 'booked';
    end if;

    v_client := client_ids[1 + (i % 8)];
    v_site := site_ids[1 + (i % 8)];
    v_type := client_types[1 + (i % 8)];
    v_value := case v_type
      when 'residential' then 2500000 + (i % 5) * 1000000
      when 'commercial' then 4500000 + (i % 3) * 1500000
      else 12000000 + (i % 4) * 3000000 end;

    insert into jobs (company_id, client_id, site_id, type, status, scheduled_at, value_kobo, notes)
    values (v_company, v_client, v_site, v_type, v_status, v_when, v_value,
            case when i % 7 = 0 then 'Client asked for extra attention to the kitchen.' end)
    returning id into v_job;

    -- Checklist (done for finished jobs)
    insert into job_checklist_items (company_id, job_id, label, done, position)
    select v_company, v_job, label, v_status in ('done', 'invoiced', 'paid') or (v_status = 'in_progress' and ord <= 3), ord - 1
    from unnest(case v_type
      when 'residential' then array['All bedrooms — dust, mop, wardrobes','Toilets & bathrooms — scrub, disinfect','Kitchen — degrease, cabinets, appliances','Living & dining — furniture, floors','Windows & nets','Final walkthrough with client']
      when 'commercial' then array['Reception & common areas','Workstations & desks','Toilets — restock & disinfect','Kitchen / pantry','Empty all bins','Floors — sweep & mop']
      else array['Remove debris & waste','Dust removal — all surfaces & fittings','Paint & cement stain removal','Windows, frames & glass','Deep floor clean','Final snag walkthrough'] end)
      with ordinality as t(label, ord);

    -- Two cleaners per job; Chidinma is on every third job so her app has work.
    v_staff := case when i % 3 = 0 then staff_ids[1] else staff_ids[1 + (i % 4)] end;
    insert into job_assignments (company_id, job_id, staff_id) values (v_company, v_job, v_staff);
    if staff_ids[2 + (i % 4)] <> v_staff then
      insert into job_assignments (company_id, job_id, staff_id) values (v_company, v_job, staff_ids[2 + (i % 4)]);
    end if;

    -- GPS check-in / check-out for started and finished jobs
    if v_status in ('in_progress', 'done', 'invoiced', 'paid') then
      insert into job_events (company_id, job_id, staff_id, type, lat, lng, located, at)
      values (v_company, v_job, v_staff, 'check_in', 6.4474 + (i % 10) * 0.01, 3.4723 - (i % 10) * 0.01, true, v_when + interval '5 minutes');
    end if;
    if v_status in ('done', 'invoiced', 'paid') then
      insert into job_events (company_id, job_id, staff_id, type, lat, lng, located, at)
      values (v_company, v_job, v_staff, 'check_out', 6.4474 + (i % 10) * 0.01, 3.4723 - (i % 10) * 0.01, true,
              v_when + make_interval(hours => 3 + (i % 3)));
    end if;

    -- Invoices + payments for billed jobs
    if v_status in ('invoiced', 'paid') then
      v_inv_stat := case
        when v_status = 'paid' then 'paid'
        when v_when < now() - interval '30 days' then 'overdue'
        else 'balance_due' end;
      insert into invoices (company_id, client_id, job_id, number, subtotal_kobo, vat_kobo, deposit_kobo, total_kobo, status, due_at, created_at)
      values (v_company, v_client, v_job, 'INV-' || lpad(v_seq::text, 4, '0'), v_value, 0, 0, v_value, v_inv_stat,
              v_when + interval '7 days', v_when + interval '6 hours')
      returning id into v_inv;
      v_seq := v_seq + 1;
      insert into invoice_lines (company_id, invoice_id, label, amount_kobo)
      values (v_company, v_inv, initcap(replace(v_type::text, '_', '-')) || ' clean', v_value);

      if v_inv_stat = 'paid' then
        insert into payments (company_id, invoice_id, job_id, amount_kobo, method, status, reference, created_at)
        values (v_company, v_inv, v_job, v_value,
                (array['transfer','cash','paystack'])[1 + (i % 3)]::payment_method, 'confirmed',
                case when i % 3 = 2 then 'PSK-' || upper(substr(md5(i::text), 1, 10)) end,
                v_when + interval '1 day');
      elsif i % 2 = 0 then
        -- part-paid: a deposit came in, balance still due
        insert into payments (company_id, invoice_id, job_id, amount_kobo, method, status, created_at)
        values (v_company, v_inv, v_job, v_value / 2, 'transfer', 'confirmed', v_when + interval '2 days');
      end if;
    end if;

    -- Client ratings on about half the finished jobs
    if v_status = 'paid' and i % 2 = 1 then
      insert into ratings (company_id, job_id, staff_id, stars, comment, created_at)
      values (v_company, v_job, v_staff, case when i % 11 = 0 then 3 when i % 4 = 1 then 4 else 5 end,
              (array['Spotless, thank you!', 'Very professional team.', 'Good job, slightly late.', null, 'Kitchen was perfect.'])[1 + (i % 5)],
              v_when + interval '1 day');
    end if;
  end loop;

  insert into invoice_counters (company_id, next_seq) values (v_company, v_seq)
  on conflict (company_id) do update set next_seq = excluded.next_seq;

  -- Quotes -------------------------------------------------------------------
  for r in
    select * from (values
      (5, 'draft',    'Deep clean — 5-bed duplex',          9500000, 3),
      (7, 'draft',    'Move-out clean — 3-bed terrace',     4800000, 1),
      (8, 'draft',    'Post-construction — 4 flats',       48000000, 0),
      (2, 'invoiced', 'Quarterly carpet shampoo (2 floors)', 6500000, 20),
      (1, 'invoiced', 'Christmas party clean-up',            3500000, 40)
    ) as t(ci, status, label, amount, days_ago)
  loop
    insert into quotes (company_id, client_id, total_kobo, status, created_at)
    values (v_company, client_ids[r.ci], r.amount, r.status, now() - make_interval(days => r.days_ago))
    returning id into v_quote;
    insert into quote_lines (company_id, quote_id, label, amount_kobo) values
      (v_company, v_quote, r.label, r.amount - r.amount / 10),
      (v_company, v_quote, 'Supplies & equipment', r.amount / 10);
  end loop;

  -- Expenses -----------------------------------------------------------------
  insert into expenses (company_id, category, note, amount_kobo, spent_on)
  select v_company, e.category, e.note, e.amount, (now() - make_interval(days => e.days_ago))::date
  from (values
    ('supplies',  'Detergent, bleach, microfibre cloths (Mile 12)', 4800000, 55),
    ('transport', 'Bolt rides — Team A, week 1',                    1650000, 52),
    ('supplies',  'Vacuum cleaner bags + mop heads',                2200000, 45),
    ('transport', 'Fuel — company bus',                             3500000, 40),
    ('other',     'Uniform printing (10 shirts)',                   3000000, 36),
    ('transport', 'Bolt rides — Team B, week 3',                    1420000, 30),
    ('supplies',  'Industrial floor polish',                        5600000, 24),
    ('transport', 'Fuel — company bus',                             3500000, 18),
    ('other',     'Data bundles for cleaners',                       600000, 14),
    ('supplies',  'Gloves, masks, refuse bags',                     1350000, 9),
    ('transport', 'Bolt rides — Team A, week 8',                    1780000, 4),
    ('supplies',  'Glass cleaner + squeegees',                       950000, 1)
  ) as e(category, note, amount, days_ago);

  -- Payroll: last month's run ------------------------------------------------
  insert into payroll_runs (company_id, period_start, period_end, total_kobo, created_at)
  values (v_company,
          date_trunc('month', now() - interval '1 month')::date,
          (date_trunc('month', now()) - interval '1 day')::date,
          0, date_trunc('month', now()) + interval '2 days')
  returning id into v_run;

  insert into payroll_items (company_id, run_id, staff_id, jobs_count, amount_kobo)
  select v_company, v_run, s.id, count(a.id), count(a.id) * s.pay_kobo
  from staff_profiles s
  join job_assignments a on a.staff_id = s.id
  join jobs j on j.id = a.job_id
  where s.company_id = v_company
    and j.status in ('done', 'invoiced', 'paid')
    and j.scheduled_at >= date_trunc('month', now() - interval '1 month')
    and j.scheduled_at < date_trunc('month', now())
  group by s.id, s.pay_kobo;

  update payroll_runs set total_kobo = (select coalesce(sum(amount_kobo), 0) from payroll_items where run_id = v_run)
  where id = v_run;

  raise notice 'Demo data loaded for Sparkle Lagos Cleaning (company %).', v_company;
end $$;

-- Test accounts for every role and scenario --------------------------------
-- Separate block so it also runs when the demo company already has data.
-- Safe to re-run: every insert checks first. Sign in with the 6-digit code
-- flow; in development the code prints in the web server's log.
--
--   owner@medja.test       Owner of Sparkle Lagos Cleaning: everything.
--   supervisor@medja.test  Supervisor: jobs, staff, clients, money; no Settings.
--   accountant@medja.test  Accountant: same owner screens, for the books.
--   cleaner@medja.test     Cleaner, linked to Chidinma Okafor: My jobs / My pay.
--   cleaner2@medja.test    Cleaner, linked to Blessing Adeyemi: a second
--                          cleaner, to check each only sees their own jobs.
--   newowner@medja.test    Signed up but no company yet: lands on onboarding.
--   rival@medja.test       Owner of a separate company (Rival Cleaners) with
--                          one client and job: checks companies never see
--                          each other's data.
do $$
declare
  v_sparkle uuid;
  v_rival   uuid;
  v_user    uuid;
  v_client  uuid;
begin
  select m.company_id into v_sparkle
  from members m join app_users u on u.id = m.user_id
  where u.email = 'owner@medja.test';
  if v_sparkle is null then
    raise notice 'Test accounts skipped: demo company not found.';
    return;
  end if;

  insert into app_users (email) values
    ('supervisor@medja.test'), ('accountant@medja.test'), ('cleaner2@medja.test'),
    ('newowner@medja.test'), ('rival@medja.test')
  on conflict (email) do nothing;

  -- Supervisor and accountant in the demo company.
  select id into v_user from app_users where email = 'supervisor@medja.test';
  insert into members (user_id, company_id, role, name)
  select v_user, v_sparkle, 'supervisor', 'Tunde Bakare'
  where not exists (select 1 from members where user_id = v_user);

  select id into v_user from app_users where email = 'accountant@medja.test';
  insert into members (user_id, company_id, role, name)
  select v_user, v_sparkle, 'accountant', 'Ngozi Eze'
  where not exists (select 1 from members where user_id = v_user);

  -- Second cleaner, linked to Blessing Adeyemi's staff profile.
  select id into v_user from app_users where email = 'cleaner2@medja.test';
  insert into members (user_id, company_id, role, name)
  select v_user, v_sparkle, 'cleaner', 'Blessing Adeyemi'
  where not exists (select 1 from members where user_id = v_user);
  update staff_profiles set user_id = v_user
  where company_id = v_sparkle and name = 'Blessing Adeyemi' and user_id is null;

  -- newowner@medja.test gets no membership on purpose (onboarding).

  -- A second, separate company for the data-isolation check.
  select id into v_user from app_users where email = 'rival@medja.test';
  select company_id into v_rival from members where user_id = v_user;
  if v_rival is null then
    insert into companies (name, city, service_types)
    values ('Rival Cleaners', 'Abuja', '{residential}')
    returning id into v_rival;
    insert into members (user_id, company_id, role, name)
    values (v_user, v_rival, 'owner', 'Emeka Obi');
    insert into clients (company_id, name, phone, kind)
    values (v_rival, 'Rival Client (Abuja)', '08000000002', 'residential')
    returning id into v_client;
    insert into jobs (company_id, client_id, type, status, scheduled_at, value_kobo)
    values (v_rival, v_client, 'residential', 'booked', now() + interval '1 day', 3000000);
  end if;

  raise notice 'Test accounts ready.';
end $$;
