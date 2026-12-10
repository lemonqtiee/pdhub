-- Run after 0002_minutes_and_section.sql (SQL Editor > New query > paste > Run).
--
-- Each class meeting can now carry its room (for example "ITB 305"), read from the COR.
-- The site works before and after this runs: until it does, rooms are simply not saved.

alter table public.class_meetings add column if not exists room text not null default '';

-- The input is a JSON list of { d: day 0-5, s: start minute, e: end minute, c: subject, room: room }.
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
  insert into public.class_meetings (officer_id, day, start_min, end_min, subject, room)
  select p_officer, (c ->> 'd')::smallint, (c ->> 's')::smallint, (c ->> 'e')::smallint, c ->> 'c', coalesce(c ->> 'room', '')
  from jsonb_array_elements(p_classes) c;
end $$;

revoke execute on function public.replace_schedule(bigint, text, jsonb, jsonb) from public, anon;
grant execute on function public.replace_schedule(bigint, text, jsonb, jsonb) to authenticated;
