-- Brownie's Assistant · data model and security
-- members: who can sign in. entries: the diary. Row Level Security protects both tables.
--
-- Run the whole file in Supabase > SQL Editor.

create table if not exists public.members (
  email text primary key            -- emails allowed to read and write the diary
);

create table if not exists public.entries (
  id         text primary key default gen_random_uuid()::text,
  type       text not null,                          -- poop, food, mood, med, exam, symptom, weight, vet, other
  date       text not null,                          -- YYYY-MM-DD
  time       text not null default '',               -- HH:MM or empty
  title      text not null default '',
  detail     jsonb not null default '{}'::jsonb,
  note       text not null default '',
  alert      text not null default '',
  raw        text not null default '',
  labs       jsonb,                                  -- lab values of an exam
  plan       jsonb,                                  -- food plan (only in the plan entry)
  created_at bigint not null default (extract(epoch from now()) * 1000)::bigint,
  at         text not null                           -- date + 'T' + (time or 00:00), used for sorting
);
create index if not exists entries_at_idx on public.entries (at desc);

-- Is the calling user on the member list?
create or replace function public.is_member() returns boolean
language sql security definer set search_path = public stable as $$
  select exists (select 1 from public.members where lower(email) = lower(auth.jwt() ->> 'email'));
$$;
grant execute on function public.is_member() to authenticated;

alter table public.members enable row level security;   -- no policies: the web app cannot read it
alter table public.entries enable row level security;

drop policy if exists "miembros leen" on public.entries;
drop policy if exists "miembros insertan" on public.entries;
drop policy if exists "miembros actualizan" on public.entries;
drop policy if exists "miembros borran" on public.entries;
create policy "miembros leen"       on public.entries for select to authenticated using (public.is_member());
create policy "miembros insertan"   on public.entries for insert to authenticated with check (public.is_member());
create policy "miembros actualizan" on public.entries for update to authenticated using (public.is_member()) with check (public.is_member());
create policy "miembros borran"     on public.entries for delete to authenticated using (public.is_member());

-- Live updates on the page
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'entries') then
    alter publication supabase_realtime add table public.entries;
  end if;
end $$;

-- After running this, add the email of each person who will use the diary:
-- insert into public.members (email) values ('tu-correo@ejemplo.com');
