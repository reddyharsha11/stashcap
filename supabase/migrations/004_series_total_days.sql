alter table public.series
  add column if not exists total_days integer not null default 11 check (total_days >= 1),
  add column if not exists start_date date not null default current_date;

notify pgrst, 'reload schema';
