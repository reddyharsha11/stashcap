alter table public.resources
  add column if not exists published_at timestamptz default now();

notify pgrst, 'reload schema';
