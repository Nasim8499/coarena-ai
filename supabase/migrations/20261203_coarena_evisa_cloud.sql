-- Coarena eVisa & AI Agent Workspace — Lovable Cloud PostgreSQL Schema
-- Tables: profiles, passports, visa_applications, visa_checks, chats, messages
-- Storage buckets: passport-scans, evisa-pdfs

create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  display_name text not null default 'Traveler',
  email text,
  preferred_language text not null default 'en',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.passports (
  id text primary key,
  user_id uuid references auth.users(id) on delete cascade,
  full_name text not null,
  passport_number text not null,
  nationality text not null default 'Bangladesh',
  dob text,
  expiry_date text,
  issue_country text default 'BGD',
  scan_path text,
  mrz_raw text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.visa_applications (
  id text primary key,
  user_id uuid references auth.users(id) on delete cascade,
  passport_id text references public.passports(id) on delete set null,
  country_code text not null,
  country_name text not null,
  portal_url text not null,
  status text not null default 'draft' check (status in ('draft', 'filling_form', 'pending_approval', 'submitted')),
  reference_number text,
  form_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.visa_checks (
  id text primary key,
  user_id uuid references auth.users(id) on delete cascade,
  country_code text not null,
  country_name text not null,
  passport_number text not null,
  visa_ref text not null,
  mode text not null check (mode in ('official_portal', 'visual_document')),
  result text not null check (result in ('verified', 'pending', 'mismatch')),
  portal_url text not null,
  notes text,
  pdf_path text,
  checked_at timestamptz not null default now()
);

create table if not exists public.chats (
  id text primary key,
  user_id uuid references auth.users(id) on delete cascade,
  bot_id text not null,
  title text not null default 'New Chat',
  updated_at timestamptz not null default now()
);

create table if not exists public.messages (
  id text primary key,
  chat_id text references public.chats(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'note')),
  content text not null,
  model text,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Storage buckets for passport bio-page scans and generated A4 PDFs
insert into storage.buckets (id, name, public)
values ('passport-scans', 'passport-scans', false), ('evisa-pdfs', 'evisa-pdfs', false)
on conflict (id) do nothing;

-- Enable RLS
alter table public.profiles enable row level security;
alter table public.passports enable row level security;
alter table public.visa_applications enable row level security;
alter table public.visa_checks enable row level security;
alter table public.chats enable row level security;
alter table public.messages enable row level security;

create policy "Users manage own profiles" on public.profiles for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own passports" on public.passports for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own visa_applications" on public.visa_applications for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own visa_checks" on public.visa_checks for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own chats" on public.chats for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own messages" on public.messages for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
