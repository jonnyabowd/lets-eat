-- Let's Eat: shared plans in Supabase.
-- Run this once in the Supabase dashboard (SQL Editor → New query → paste → Run).
-- One row per trip: plans.id is the part of the link after "#" ("main" when there's none).

create table if not exists public.plans (
  id         text primary key check (char_length(id) between 1 and 60),
  plan       jsonb not null check (pg_column_size(plan) < 500000),
  rev        text,                       -- which browser wrote it last, so it can ignore its own echo
  updated_at timestamptz not null default now()
);

alter table public.plans enable row level security;

-- Projects made without "Grant API access to new tables automatically" need this for the browser to see the table
grant select, insert, update on public.plans to anon, authenticated;

-- Anyone with the link can read and edit a trip, like a shared doc. Nobody can delete one.
drop policy if exists "read plans"   on public.plans;
drop policy if exists "add plans"    on public.plans;
drop policy if exists "edit plans"   on public.plans;
create policy "read plans" on public.plans for select to anon, authenticated using (true);
create policy "add plans"  on public.plans for insert to anon, authenticated with check (true);
create policy "edit plans" on public.plans for update to anon, authenticated using (true) with check (true);

-- Keep updated_at honest whatever the browser sends
create or replace function public.plans_touch() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists plans_touch on public.plans;
create trigger plans_touch before insert or update on public.plans
  for each row execute function public.plans_touch();

-- Live updates: everyone with the trip open sees changes as they happen
do $$ begin
  alter publication supabase_realtime add table public.plans;
exception when duplicate_object then null; end $$;
