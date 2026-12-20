-- Let's Eat: shared plans in Supabase.
-- Run this in the Supabase dashboard (SQL Editor → New query → paste → Run). It's safe to run again.
--
-- A trip's link is its name, hyphenated: …/lets-eat/#west-texas-crew-meetup. Knowing that name is the
-- access code. Browsers can't read the table or list trips: they can only open a trip by its exact name,
-- claim a new name (refused if it's taken) and save a trip that exists. Nobody can delete one.

create table if not exists public.plans (
  id         text primary key check (char_length(id) between 1 and 60),
  plan       jsonb not null check (pg_column_size(plan) < 500000),
  rev        text,
  updated_at timestamptz not null default now()
);

-- Row-level security with no policies: direct table access is closed to browsers
alter table public.plans enable row level security;
drop policy if exists "read plans" on public.plans;
drop policy if exists "add plans"  on public.plans;
drop policy if exists "edit plans" on public.plans;
revoke all on public.plans from anon, authenticated;

create or replace function public.plans_touch() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists plans_touch on public.plans;
create trigger plans_touch before insert or update on public.plans
  for each row execute function public.plans_touch();

-- Trip names: lowercase letters and numbers joined by single hyphens, up to 60 characters
create or replace function public.trip_name_ok(p_id text) returns boolean language sql immutable as $$
  select p_id ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(p_id) <= 60
$$;

create or replace function public.get_plan(p_id text) returns jsonb
language sql stable security definer set search_path = public as $$
  select plan from plans where id = p_id
$$;

-- true if the name was free and the trip now exists; false if someone already has that name
create or replace function public.create_plan(p_id text, p_plan jsonb) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not trip_name_ok(p_id) then raise exception 'bad trip name'; end if;
  insert into plans(id, plan) values (p_id, p_plan) on conflict (id) do nothing;
  return found;
end $$;

-- Saves only a trip that already exists, so saving can't be used to claim names
create or replace function public.save_plan(p_id text, p_plan jsonb) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update plans set plan = p_plan where id = p_id;
  return found;
end $$;

revoke all on function public.get_plan(text), public.create_plan(text, jsonb), public.save_plan(text, jsonb) from public;
grant execute on function public.get_plan(text), public.create_plan(text, jsonb), public.save_plan(text, jsonb) to anon, authenticated;

-- Live updates go over a broadcast channel per trip (trip:<name>), not table changes
do $$ begin
  alter publication supabase_realtime drop table public.plans;
exception when undefined_object or undefined_table then null; end $$;
