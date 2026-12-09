-- Jalankan seluruh SQL ini di Supabase SQL Editor.
create extension if not exists pgcrypto;
create table if not exists public.courses (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 name text not null, lecturer text default '', room text default '', color text default '#6D93FF', created_at timestamptz default now()
);
create table if not exists public.schedules (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 course_id uuid references public.courses(id) on delete set null, title text not null, day_of_week int not null check(day_of_week between 0 and 6),
 start_time time not null, end_time time not null, room text default '', lecturer text default '', color text default '#6D93FF', created_at timestamptz default now()
);
create table if not exists public.tasks (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 title text not null, description text default '', due_at timestamptz, priority text default 'medium' check(priority in ('low','medium','high')),
 status text default 'todo' check(status in ('todo','doing','done')), course text default '', created_at timestamptz default now(), completed_at timestamptz
);
create table if not exists public.notes (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 title text not null, content text default '', course text default '', tags text[] default '{}', updated_at timestamptz default now()
);
create table if not exists public.events (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 title text not null, event_date date not null, event_type text default 'event', details text default '', created_at timestamptz default now()
);
create table if not exists public.study_sessions (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 started_at timestamptz not null, duration_seconds int not null, label text default 'Belajar', created_at timestamptz default now()
);
create table if not exists public.notifications (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 title text not null, body text default '', read boolean default false, remind_at timestamptz, created_at timestamptz default now()
);
create table if not exists public.transactions (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 type text not null check(type in ('in','out')), title text not null, amount numeric(14,2) not null check(amount > 0),
 category text not null default 'Lainnya', tx_date date not null default current_date, note text default '', created_at timestamptz default now()
);
-- Aktifkan RLS dan kebijakan kepemilikan untuk setiap tabel.
do $$ declare t text; begin
 foreach t in array array['courses','schedules','tasks','notes','events','study_sessions','notifications','transactions'] loop
  execute format('alter table public.%I enable row level security', t);
  execute format('drop policy if exists "Users manage own %I" on public.%I', t, t);
  execute format('create policy "Users manage own %I" on public.%I for all using (auth.uid() = user_id) with check (auth.uid() = user_id)', t, t);
 end loop;
end $$;
-- Bucket private untuk dokumen. Buat bucket bernama academic-files di Storage, lalu policy:
insert into storage.buckets (id,name,public) values ('academic-files','academic-files',false) on conflict (id) do nothing;
create policy "Private file access" on storage.objects for all to authenticated using (bucket_id='academic-files' and (storage.foldername(name))[1]=auth.uid()::text) with check (bucket_id='academic-files' and (storage.foldername(name))[1]=auth.uid()::text);
