-- Robb — Initial Schema
-- Run via: supabase db push  OR  paste into Supabase SQL editor

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Users (mirrors auth.users, stores app-level profile)
create table public.users (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text not null,
  role        text not null check (role in ('investor', 'contractor')),
  stripe_account_id text,
  created_at  timestamptz default now()
);

-- Auto-create user row on sign-up
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.users (id, email, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'role', 'investor')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Projects
create table public.projects (
  id            uuid primary key default uuid_generate_v4(),
  title         text not null,
  investor_id   uuid not null references public.users(id),
  contractor_id uuid references public.users(id),
  status        text not null default 'active' check (status in ('active', 'complete', 'disputed')),
  created_at    timestamptz default now()
);

-- Phases
create table public.phases (
  id          uuid primary key default uuid_generate_v4(),
  project_id  uuid not null references public.projects(id) on delete cascade,
  title       text not null,
  amount      integer not null, -- stored in cents
  status      text not null default 'pending'
              check (status in ('pending', 'funded', 'submitted', 'approved', 'released', 'disputed')),
  "order"     integer not null default 1,
  created_at  timestamptz default now()
);

-- Submissions (one per phase, re-submitted if disputed)
create table public.submissions (
  id             uuid primary key default uuid_generate_v4(),
  phase_id       uuid not null references public.phases(id) on delete cascade,
  contractor_id  uuid not null references public.users(id),
  notes          text,
  submitted_at   timestamptz default now(),
  status         text not null default 'pending'
                 check (status in ('pending', 'approved', 'disputed'))
);

-- Media (photos/video attached to a submission)
create table public.media (
  id             uuid primary key default uuid_generate_v4(),
  submission_id  uuid not null references public.submissions(id) on delete cascade,
  file_url       text not null,
  lat            double precision,
  lng            double precision,
  captured_at    timestamptz default now()
);

-- Transactions (Stripe payment tracking)
create table public.transactions (
  id                      uuid primary key default uuid_generate_v4(),
  phase_id                uuid not null references public.phases(id) on delete cascade,
  stripe_payment_intent_id text,
  amount                  integer not null, -- cents
  fee                     integer not null default 0, -- platform fee in cents
  status                  text not null default 'pending'
                          check (status in ('pending', 'held', 'released', 'refunded', 'failed')),
  created_at              timestamptz default now()
);

-- Row Level Security
alter table public.users       enable row level security;
alter table public.projects    enable row level security;
alter table public.phases      enable row level security;
alter table public.submissions enable row level security;
alter table public.media       enable row level security;
alter table public.transactions enable row level security;

-- Users: can read own row, update own row
create policy "Users can view own profile"      on public.users for select using (auth.uid() = id);
create policy "Users can update own profile"    on public.users for update using (auth.uid() = id);

-- Projects: investor owns, contractor can read assigned
create policy "Investors can manage own projects"
  on public.projects for all
  using (auth.uid() = investor_id);

create policy "Contractors can view assigned projects"
  on public.projects for select
  using (auth.uid() = contractor_id);

-- Phases: visible to project members
create policy "Phase access for project members"
  on public.phases for select
  using (
    exists (
      select 1 from public.projects p
      where p.id = phases.project_id
        and (p.investor_id = auth.uid() or p.contractor_id = auth.uid())
    )
  );

create policy "Investors can insert phases"
  on public.phases for insert
  with check (
    exists (
      select 1 from public.projects p
      where p.id = phases.project_id and p.investor_id = auth.uid()
    )
  );

create policy "Investors can update phase status"
  on public.phases for update
  using (
    exists (
      select 1 from public.projects p
      where p.id = phases.project_id and p.investor_id = auth.uid()
    )
  );

-- Submissions: contractor inserts, both parties can read
create policy "Project members can view submissions"
  on public.submissions for select
  using (
    exists (
      select 1 from public.phases ph
      join public.projects p on p.id = ph.project_id
      where ph.id = submissions.phase_id
        and (p.investor_id = auth.uid() or p.contractor_id = auth.uid())
    )
  );

create policy "Contractors can insert submissions"
  on public.submissions for insert
  with check (auth.uid() = contractor_id);

create policy "Investors can update submission status"
  on public.submissions for update
  using (
    exists (
      select 1 from public.phases ph
      join public.projects p on p.id = ph.project_id
      where ph.id = submissions.phase_id and p.investor_id = auth.uid()
    )
  );

-- Media: project members can view; contractor inserts
create policy "Project members can view media"
  on public.media for select
  using (
    exists (
      select 1 from public.submissions s
      join public.phases ph on ph.id = s.phase_id
      join public.projects p on p.id = ph.project_id
      where s.id = media.submission_id
        and (p.investor_id = auth.uid() or p.contractor_id = auth.uid())
    )
  );

create policy "Contractors can insert media"
  on public.media for insert
  with check (
    exists (
      select 1 from public.submissions s
      where s.id = media.submission_id and s.contractor_id = auth.uid()
    )
  );

-- Transactions: visible to project investor
create policy "Investors can view transactions"
  on public.transactions for select
  using (
    exists (
      select 1 from public.phases ph
      join public.projects p on p.id = ph.project_id
      where ph.id = transactions.phase_id and p.investor_id = auth.uid()
    )
  );

-- Storage bucket for submission media
-- Create this in Supabase dashboard: Storage > New Bucket > "submission-media" (public)
