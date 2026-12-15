-- Straight Line database schema
-- Paste this whole file into Supabase: SQL Editor -> New query -> Run.

-- Calendar time blocks (classes, study sessions, shifts, appointments)
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null,
  category text not null default 'personal'
    check (category in ('class', 'study', 'work', 'personal')),
  date date not null,                       -- the day of a one-off event, or the first day of a repeating one
  start_time text not null,                 -- "HH:MM" (24h)
  end_time text not null,                   -- "HH:MM" (24h)
  repeat_days smallint[] not null default '{}', -- 0=Sun ... 6=Sat; empty = does not repeat
  repeat_until date,                        -- last day a repeating event happens (null = forever)
  created_at timestamptz not null default now()
);

-- To-dos
create table if not exists public.todos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null,
  category text not null default 'personal'
    check (category in ('class', 'study', 'work', 'personal')),
  due_date date,                            -- null = no due date
  today_date date,                          -- set when you tap "Do today"; unfinished items roll over
  snoozed_until date,                       -- 2-day reminder is hidden until this day
  done boolean not null default false,
  done_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists events_user_idx on public.events (user_id);
create index if not exists todos_user_idx on public.todos (user_id);

-- Row Level Security: every user can only see and change their own rows
alter table public.events enable row level security;
alter table public.todos enable row level security;

drop policy if exists "own events" on public.events;
create policy "own events" on public.events
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "own todos" on public.todos;
create policy "own todos" on public.todos
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
