alter table public.resources
  add column if not exists seo_title text,
  add column if not exists seo_description text,
  add column if not exists og_image_url text,
  add column if not exists noindex boolean not null default false;

alter table public.series
  add column if not exists seo_title text,
  add column if not exists seo_description text,
  add column if not exists og_image_url text,
  add column if not exists noindex boolean not null default false;

notify pgrst, 'reload schema';
