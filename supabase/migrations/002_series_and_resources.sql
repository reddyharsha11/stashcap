create table if not exists public.series (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 160),
  slug text not null unique check (slug ~* '^[a-z0-9-]+$'),
  description text not null default '',
  cover_url text,
  published boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.series enable row level security;

create policy "Public read published series"
  on public.series for select
  using (published = true or public.is_staff());

create policy "Staff manage series"
  on public.series for all
  using (public.is_staff())
  with check (public.is_staff());

create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  series_id uuid references public.series(id) on delete set null,
  day_number integer,
  title text not null check (char_length(title) between 2 and 160),
  slug text not null unique check (slug ~* '^[a-z0-9-]+$'),
  summary text not null default '',
  body text not null default '',
  preview_url text,
  download_url text,
  external_url text,
  tags text[] not null default '{}',
  category_id uuid references public.categories(id) on delete set null,
  published boolean not null default true,
  views_count integer not null default 0,
  downloads_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.resources enable row level security;

create policy "Public read published resources"
  on public.resources for select
  using (published = true or public.is_staff());

create policy "Staff manage resources"
  on public.resources for all
  using (public.is_staff())
  with check (public.is_staff());

notify pgrst, 'reload schema';
