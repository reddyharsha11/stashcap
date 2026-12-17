alter table public.resources
  add column if not exists carousel_images jsonb not null default '[]'::jsonb,
  add column if not exists ai_prompt text not null default '',
  add column if not exists opportunity_plan text not null default '';

notify pgrst, 'reload schema';
