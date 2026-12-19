alter table public.site_settings
  add column if not exists about_likith_instagram_handle text not null default 'ft.likithh',
  add column if not exists about_likith_instagram_url text not null default 'https://instagram.com/ft.likithh',
  add column if not exists about_harsha_linkedin_url text not null default 'https://www.linkedin.com/in/harshavardhanreddy-/',
  add column if not exists about_likith_portrait text not null default '',
  add column if not exists about_harsha_portrait text not null default '',
  add column if not exists about_likith_title text not null default 'Content Creator',
  add column if not exists about_harsha_title text not null default 'Platform Builder';

update public.site_settings
set
  about_likith_instagram_handle = coalesce(nullif(about_likith_instagram_handle, ''), 'ft.likithh'),
  about_likith_instagram_url = coalesce(nullif(about_likith_instagram_url, ''), 'https://instagram.com/ft.likithh'),
  about_harsha_linkedin_url = coalesce(nullif(about_harsha_linkedin_url, ''), 'https://www.linkedin.com/in/harshavardhanreddy-/')
where id = 1;

notify pgrst, 'reload schema';
