-- Run after 0001_init.sql (SQL Editor > New query > paste > Run).
--
-- 1. Class times are stored as minutes after midnight, so a class at 1:30 PM works (810).
--    Existing rows are converted from whole hours.
-- 2. Officers get a section (for example "WMA-3A"), read from their COR.
-- 3. replace_schedule can also update an officer's name, program and section in the same step.

alter table public.officers add column if not exists section text not null default '';

alter table public.class_meetings add column if not exists start_min smallint;
alter table public.class_meetings add column if not exists end_min smallint;
update public.class_meetings set start_min = start_hour * 60, end_min = end_hour * 60 where start_min is null;
alter table public.class_meetings alter column start_min set not null;
alter table public.class_meetings alter column end_min set not null;
-- Dropping the old columns also drops the checks that mention them.
alter table public.class_meetings drop column if exists start_hour;
alter table public.class_meetings drop column if exists end_hour;
alter table public.class_meetings drop constraint if exists class_meetings_times_ok;
alter table public.class_meetings add constraint class_meetings_times_ok
  check (start_min between 0 and 1439 and end_min between 1 and 1440 and end_min > start_min);

-- The input is a JSON list of { d: day 0-5, s: start minute, e: end minute, c: subject }.
drop function if exists public.replace_schedule(bigint, text, jsonb);
create or replace function public.replace_schedule(p_officer bigint, p_cor text, p_classes jsonb, p_details jsonb default null)
returns void language plpgsql security invoker set search_path = public as $$
begin
  update public.officers set
    cor_file = p_cor,
    name     = coalesce(nullif(trim(p_details ->> 'name'), ''), name),
    program  = coalesce(p_details ->> 'program', program),
    section  = coalesce(p_details ->> 'section', section)
  where id = p_officer;
  if not found then raise exception 'Officer not found'; end if;
  delete from public.class_meetings where officer_id = p_officer;
  insert into public.class_meetings (officer_id, day, start_min, end_min, subject)
  select p_officer, (c ->> 'd')::smallint, (c ->> 's')::smallint, (c ->> 'e')::smallint, c ->> 'c'
  from jsonb_array_elements(p_classes) c;
end $$;

revoke execute on function public.replace_schedule(bigint, text, jsonb, jsonb) from public, anon;
grant execute on function public.replace_schedule(bigint, text, jsonb, jsonb) to authenticated;
