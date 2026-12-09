-- Programmers' Den Org Hub: schema and access rules.
-- Run once in Supabase: SQL Editor > New query > paste this whole file > Run.
--
-- Roles: admin, officer, finance.
--   admin   manages officers, schedules, deployments and members. Can READ finance rows but not add them.
--   finance reads and records finance entries.
--   officer uses Resources only (files live in Google Drive, not here).
-- Access is enforced here with row-level security, not just in the interface.

-- The first admin. Change this email before running if the org's admin account is different.
-- (A person with this email becomes admin the first time their login is created.)
create or replace function public.bootstrap_admin_email() returns text
language sql immutable as $$ select 'progdenofficial@gmail.com'::text $$;

-- ---------------------------------------------------------------- profiles
create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  email      text not null,
  name       text not null default '',
  role       text not null default 'officer' check (role in ('admin', 'officer', 'finance')),
  created_at timestamptz not null default now()
);

-- Role of the signed-in user. SECURITY DEFINER so policies can read it without recursing.
create or replace function public.app_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;

-- Every new login gets a profile. The role comes from app_metadata, which only the server
-- (service role) can set. The bootstrap admin email always becomes admin.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'name', ''),
    case
      when lower(new.email) = lower(public.bootstrap_admin_email()) then 'admin'
      when new.raw_app_meta_data ->> 'role' in ('admin', 'officer', 'finance') then new.raw_app_meta_data ->> 'role'
      else 'officer'
    end
  );
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- If the bootstrap admin already has a login, make sure they are an admin.
insert into public.profiles (id, email, name, role)
select id, email, '', 'admin' from auth.users where lower(email) = lower(public.bootstrap_admin_email())
on conflict (id) do update set role = 'admin';

-- ---------------------------------------------------------------- officers and schedules
create table if not exists public.officers (
  id         bigint generated always as identity primary key,
  name       text not null,
  role_title text not null default '',
  program    text not null default '',
  cor_file   text,
  created_at timestamptz not null default now()
);

create table if not exists public.class_meetings (
  id         bigint generated always as identity primary key,
  officer_id bigint not null references public.officers (id) on delete cascade,
  day        smallint not null check (day between 0 and 5),   -- 0 = Mon ... 5 = Sat
  start_hour smallint not null check (start_hour between 0 and 23),
  end_hour   smallint not null check (end_hour between 1 and 24),
  subject    text not null,
  check (end_hour > start_hour)
);
create index if not exists class_meetings_officer_idx on public.class_meetings (officer_id);

create table if not exists public.deployments (
  id         bigint generated always as identity primary key,
  event_name text not null,
  day        smallint not null check (day between 0 and 5),
  start_hour smallint not null check (start_hour between 0 and 23),
  end_hour   smallint not null check (end_hour between 1 and 24),
  officer_id bigint not null references public.officers (id) on delete cascade,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  check (end_hour > start_hour)
);

-- Replaces an officer's whole schedule in one step, so a failed save never leaves a half schedule.
-- Runs as the caller, so the admin-only policies below still apply.
create or replace function public.replace_schedule(p_officer bigint, p_cor text, p_classes jsonb)
returns void language plpgsql security invoker set search_path = public as $$
begin
  update public.officers set cor_file = p_cor where id = p_officer;
  if not found then raise exception 'Officer not found'; end if;
  delete from public.class_meetings where officer_id = p_officer;
  insert into public.class_meetings (officer_id, day, start_hour, end_hour, subject)
  select p_officer, (c ->> 'd')::smallint, (c ->> 's')::smallint, (c ->> 'e')::smallint, c ->> 'c'
  from jsonb_array_elements(p_classes) c;
end $$;

-- ---------------------------------------------------------------- finance
create table if not exists public.txns (
  id           bigint generated always as identity primary key,
  entry_date   date not null,
  description  text not null,
  type         text not null check (type in ('in', 'out', 'transfer')),
  account      text check (account in ('cash', 'bank', 'gcash')),
  from_account text check (from_account in ('cash', 'bank', 'gcash')),
  to_account   text check (to_account in ('cash', 'bank', 'gcash')),
  amount       numeric(12, 2) not null check (amount > 0),
  created_by   uuid default auth.uid(),
  created_at   timestamptz not null default now(),
  check (
    (type in ('in', 'out') and account is not null and from_account is null and to_account is null)
    or (type = 'transfer' and account is null and from_account is not null and to_account is not null and from_account <> to_account)
  )
);

-- ---------------------------------------------------------------- row-level security
alter table public.profiles       enable row level security;
alter table public.officers       enable row level security;
alter table public.class_meetings enable row level security;
alter table public.deployments    enable row level security;
alter table public.txns           enable row level security;

drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select to authenticated
  using (id = auth.uid() or public.app_role() = 'admin');
-- No insert/update/delete policies: profiles change only through the server (service role).

drop policy if exists officers_admin on public.officers;
create policy officers_admin on public.officers for all to authenticated
  using (public.app_role() = 'admin') with check (public.app_role() = 'admin');

drop policy if exists class_meetings_admin on public.class_meetings;
create policy class_meetings_admin on public.class_meetings for all to authenticated
  using (public.app_role() = 'admin') with check (public.app_role() = 'admin');

drop policy if exists deployments_admin on public.deployments;
create policy deployments_admin on public.deployments for all to authenticated
  using (public.app_role() = 'admin') with check (public.app_role() = 'admin');

-- Finance: finance and admins can read entries; only finance can add them. Entries cannot be edited or deleted.
drop policy if exists txns_read on public.txns;
create policy txns_read on public.txns for select to authenticated using (public.app_role() in ('finance', 'admin'));
drop policy if exists txns_insert on public.txns;
create policy txns_insert on public.txns for insert to authenticated with check (public.app_role() = 'finance');

-- Signed-out visitors get nothing at all.
revoke all on public.profiles, public.officers, public.class_meetings, public.deployments, public.txns from anon;
revoke execute on function public.replace_schedule(bigint, text, jsonb) from public, anon;
grant execute on function public.replace_schedule(bigint, text, jsonb) to authenticated;

-- Exact permissions for signed-in users. Row-level security above then decides which rows they can touch.
-- (New Supabase projects do not grant these automatically, and the defaults they do hand out
-- include TRUNCATE, which would skip row-level security, so everything is reset first.)
revoke all on public.profiles, public.officers, public.class_meetings, public.deployments, public.txns from authenticated;
grant usage on schema public to authenticated;
grant select on public.profiles to authenticated;
grant select, insert, update, delete on public.officers, public.class_meetings, public.deployments to authenticated;
grant select, insert on public.txns to authenticated;

-- The server (service role) needs table access too. It skips row-level security but not these grants.
grant usage on schema public to service_role;
grant all on public.profiles, public.officers, public.class_meetings, public.deployments, public.txns to service_role;
