alter table public.resources
  add column if not exists type text not null default 'guide',
  add column if not exists cover_url text,
  add column if not exists steps jsonb not null default '[]'::jsonb,
  add column if not exists difficulty text not null default 'beginner',
  add column if not exists is_featured boolean not null default false;

notify pgrst, 'reload schema';
