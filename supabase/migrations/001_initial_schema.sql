-- ============================================================================
-- Stashcap - Initial Schema, Constraints, Indexes, RLS, Storage & Seed Data
-- ============================================================================

create extension if not exists "pgcrypto";

-- Helper functions reading role from JWT app_metadata (tamper-proof)
create or replace function public.current_app_role()
returns text
language sql
stable
as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '');
$$;

create or replace function public.is_staff()
returns boolean
language sql
stable
as $$
  select public.current_app_role() in ('admin', 'editor');
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
as $$
  select public.current_app_role() = 'admin';
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. PROFILES
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  role text not null default 'editor' check (role in ('admin', 'editor')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;

create policy "Users view own profile or admin views all"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

create policy "Users update own name"
  on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select role from public.profiles where id = auth.uid())
    and is_active = (select is_active from public.profiles where id = auth.uid())
  );

create policy "Admins manage all profiles"
  on public.profiles for all
  using (public.is_admin())
  with check (public.is_admin());

-- 2. CATEGORIES
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 2 and 60),
  slug text not null unique check (slug ~* '^[a-z0-9-]+$'),
  description text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_categories_sort on public.categories(sort_order, name);
alter table public.categories enable row level security;

create policy "Public read categories"
  on public.categories for select
  using (true);

create policy "Staff manage categories"
  on public.categories for all
  using (public.is_staff())
  with check (public.is_staff());

-- 3. SERIES
create table if not exists public.series (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 120),
  slug text not null unique check (slug ~* '^[a-z0-9-]+$'),
  description text not null default '',
  cover_url text check (cover_url is null or cover_url ~* '^(https?://|/)'),
  sort_order integer not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_series_pub_sort on public.series(published, sort_order, created_at desc);

create trigger trg_series_updated_at
  before update on public.series
  for each row execute function public.set_updated_at();

alter table public.series enable row level security;

create policy "Public read published series"
  on public.series for select
  using (published = true or public.is_staff());

create policy "Staff manage series"
  on public.series for all
  using (public.is_staff())
  with check (public.is_staff());

-- 4. RESOURCES (guides, tools, downloads)
create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  type text not null default 'guide' check (type in ('guide', 'tool', 'download')),
  title text not null check (char_length(title) between 2 and 160),
  slug text not null unique check (slug ~* '^[a-z0-9-]+$'),
  summary text not null default '',
  body text not null default '',
  steps jsonb not null default '[]'::jsonb,
  category_id uuid references public.categories(id) on delete set null,
  series_id uuid references public.series(id) on delete set null,
  day_number integer check (day_number is null or day_number >= 1),
  cover_url text check (cover_url is null or cover_url ~* '^(https?://|/)'),
  external_url text check (external_url is null or external_url ~* '^https?://'),
  download_url text check (download_url is null or download_url ~* '^https?://'),
  published boolean not null default false,
  published_at timestamptz,
  views_count integer not null default 0,
  downloads_count integer not null default 0,
  author_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_resources_pub_created on public.resources(published, published_at desc, created_at desc);
create index if not exists idx_resources_type on public.resources(type, published);
create index if not exists idx_resources_category on public.resources(category_id);
create index if not exists idx_resources_series_day on public.resources(series_id, day_number);
create index if not exists idx_resources_slug on public.resources(slug);

create trigger trg_resources_updated_at
  before update on public.resources
  for each row execute function public.set_updated_at();

alter table public.resources enable row level security;

create policy "Public read published resources"
  on public.resources for select
  using (published = true or public.is_staff());

create policy "Staff manage resources"
  on public.resources for all
  using (public.is_staff())
  with check (public.is_staff());

-- 5. MEDIA
create table if not exists public.media (
  id uuid primary key default gen_random_uuid(),
  filename text not null,
  storage_path text not null unique,
  public_url text not null,
  mime_type text not null,
  size_bytes integer not null check (size_bytes >= 0),
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_media_created on public.media(created_at desc);
alter table public.media enable row level security;

create policy "Public read media"
  on public.media for select
  using (true);

create policy "Staff manage media"
  on public.media for all
  using (public.is_staff())
  with check (public.is_staff());

-- 6. FEATURED (curated Instagram posts)
create table if not exists public.featured (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 140),
  caption text not null default '',
  post_url text not null check (post_url ~* '^https?://'),
  thumbnail_url text check (thumbnail_url is null or thumbnail_url ~* '^(https?://|/)'),
  media_type text not null default 'reel' check (media_type in ('reel', 'carousel', 'post')),
  sort_order integer not null default 0,
  visible boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_featured_sort on public.featured(visible, sort_order, created_at desc);
alter table public.featured enable row level security;

create policy "Public read visible featured"
  on public.featured for select
  using (visible = true or public.is_staff());

create policy "Staff manage featured"
  on public.featured for all
  using (public.is_staff())
  with check (public.is_staff());

-- 7. SETTINGS (Singleton row id = 1)
create table if not exists public.settings (
  id integer primary key default 1 check (id = 1),
  creator_name text not null default 'LIKITH',
  instagram_handle text not null default 'likith.creates',
  instagram_url text not null default 'https://instagram.com/likith.creates',
  youtube_url text not null default '',
  twitter_url text not null default '',
  about_title text not null default 'Built for creators who want to keep the good stuff.',
  about_body text not null default 'I break down visual design, motion, and creator workflows into practical steps. Every Reel or carousel has a home here—organised by series and by day with the exact tools, files, and settings.',
  about_tags jsonb not null default '["Series-organised","Creator-tested","Ready to use"]'::jsonb,
  seo_title text not null default 'Stashcap — Techniques, Tools & Creator Resources',
  seo_description text not null default 'Curated techniques, tools, and downloadable kits organised by series and by day.',
  og_image_url text not null default '/hero-poster.jpg',
  updated_at timestamptz not null default now()
);

create trigger trg_settings_updated_at
  before update on public.settings
  for each row execute function public.set_updated_at();

alter table public.settings enable row level security;

create policy "Public read settings"
  on public.settings for select
  using (true);

create policy "Admins manage settings"
  on public.settings for all
  using (public.is_admin())
  with check (public.is_admin());

-- 8. HERO SETTINGS (Singleton row id = 1)
create table if not exists public.hero_settings (
  id integer primary key default 1 check (id = 1),
  headline text not null default 'A keyboard full of useful things.',
  highlight_word text not null default 'useful',
  description text not null default 'Techniques, tools, and downloadable kits shared on Instagram—organised by series and by day so you can actually find and use them.',
  primary_cta_label text not null default 'Explore Resources',
  primary_cta_href text not null default '/explore',
  secondary_cta_label text not null default 'About the Creator',
  secondary_cta_href text not null default '/about',
  desktop_video_url text not null default '',
  mobile_video_url text not null default '',
  poster_url text not null default '',
  updated_at timestamptz not null default now()
);

create trigger trg_hero_settings_updated_at
  before update on public.hero_settings
  for each row execute function public.set_updated_at();

alter table public.hero_settings enable row level security;

create policy "Public read hero_settings"
  on public.hero_settings for select
  using (true);

create policy "Staff manage hero_settings"
  on public.hero_settings for all
  using (public.is_staff())
  with check (public.is_staff());

-- 9. EVENTS (Analytics)
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null check (event_type in ('view', 'download', 'outbound_click')),
  resource_id uuid references public.resources(id) on delete cascade,
  featured_id uuid references public.featured(id) on delete cascade,
  path text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_events_created on public.events(created_at desc);
create index if not exists idx_events_type on public.events(event_type, created_at desc);
alter table public.events enable row level security;

create policy "Public insert events"
  on public.events for insert
  with check (true);

create policy "Staff read events"
  on public.events for select
  using (public.is_staff());

-- 10. STORAGE BUCKETS & POLICIES
insert into storage.buckets (id, name, public)
values ('downloads', 'downloads', true), ('media', 'media', true)
on conflict (id) do nothing;

create policy "Public read downloads and media"
  on storage.objects for select
  using (bucket_id in ('downloads', 'media'));

create policy "Staff upload downloads and media"
  on storage.objects for insert
  with check (bucket_id in ('downloads', 'media') and public.is_staff());

create policy "Staff update downloads and media"
  on storage.objects for update
  using (bucket_id in ('downloads', 'media') and public.is_staff());

create policy "Staff delete downloads and media"
  on storage.objects for delete
  using (bucket_id in ('downloads', 'media') and public.is_staff());

-- 11. SEED DATA
insert into public.settings (id) values (1) on conflict (id) do nothing;
insert into public.hero_settings (id) values (1) on conflict (id) do nothing;

insert into public.categories (name, slug, description, sort_order) values
  ('Design Systems', 'design-systems', 'Colour palettes, typography scales, and UI foundations.', 1),
  ('Motion & Reels', 'motion-reels', 'Keyframes, transitions, and short-form video pacing.', 2),
  ('Creator Tools', 'creator-tools', 'Web apps, plugins, and daily workflow utilities.', 3),
  ('Templates & Kits', 'templates-kits', 'Ready-to-use files, presets, and starter packs.', 4)
on conflict (slug) do nothing;

insert into public.series (title, slug, description, sort_order, published) values
  ('30 Days of Tactile UI', '30-days-tactile-ui', 'Daily breakdowns on building physical-feeling interfaces, colour contrast, and micro-interactions.', 1, true),
  ('Zero-Bloat Creator Stack', 'zero-bloat-creator-stack', 'The exact tools, fonts, and export pipelines used to ship daily content.', 2, true)
on conflict (slug) do nothing;

insert into public.resources (type, title, slug, summary, body, steps, category_id, series_id, day_number, external_url, published, published_at)
select
  'guide',
  'Build a 5-Shade Brand Palette From One Colour',
  'five-shade-brand-palette',
  'Turn a single royal blue into a usable UI and social-post colour system with accessible contrast.',
  '<p>Most creator kits fail because they pick five unrelated colours. Start with one hero hue and derive tints and shades mathematically.</p>',
  '[{"title":"Pick your anchor hue","detail":"Choose one saturated primary colour (e.g. #1447E6) and lock its saturation."},{"title":"Generate 2 tints and 2 shades","detail":"Step lightness up by 18% and 34% for surfaces, and down by 16% and 32% for ink and borders."},{"title":"Verify WCAG AA contrast","detail":"Test body text against your lightest paper tint to ensure at least 4.5:1 contrast."}]'::jsonb,
  c.id,
  s.id,
  1,
  null,
  true,
  now() - interval '3 days'
from public.categories c, public.series s
where c.slug = 'design-systems' and s.slug = '30-days-tactile-ui'
on conflict (slug) do nothing;

insert into public.resources (type, title, slug, summary, body, steps, category_id, series_id, day_number, external_url, published, published_at)
select
  'guide',
  'Frame Once for Both Reels and Feed Carousels',
  'frame-once-reels-and-carousels',
  'A safe-zone grid that lets you export 9:16 video and 4:5 feed crops without losing your subject.',
  '<p>Stop re-editing every post twice. Build a 1080x1920 master frame with a 1080x1350 central safe zone.</p>',
  '[{"title":"Set up the 1080x1920 canvas","detail":"Add horizontal guides at y=285px and y=1635px."},{"title":"Keep faces and captions inside the safe zone","detail":"Everything critical sits inside the central 1080x1350 rectangle."},{"title":"Batch export both ratios","detail":"Export full 9:16 for Reels, then crop to 4:5 for feed."}]'::jsonb,
  c.id,
  s.id,
  2,
  null,
  true,
  now() - interval '2 days'
from public.categories c, public.series s
where c.slug = 'motion-reels' and s.slug = '30-days-tactile-ui'
on conflict (slug) do nothing;

insert into public.resources (type, title, slug, summary, body, steps, category_id, series_id, day_number, external_url, published, published_at)
select
  'tool',
  'Figma',
  'figma',
  'Collaborative interface and social-carousel design in the browser.',
  '<p>Daily driver for carousel templates, thumbnail layouts, and component libraries.</p>',
  '[]'::jsonb,
  c.id,
  s.id,
  1,
  'https://figma.com',
  true,
  now() - interval '5 days'
from public.categories c, public.series s
where c.slug = 'creator-tools' and s.slug = 'zero-bloat-creator-stack'
on conflict (slug) do nothing;

insert into public.resources (type, title, slug, summary, body, steps, category_id, series_id, day_number, external_url, published, published_at)
select
  'tool',
  'Coolors Contrast & Palette',
  'coolors',
  'Fast palette generator with built-in WCAG contrast checking.',
  '<p>Great for testing colour pairs before committing to a full carousel series.</p>',
  '[]'::jsonb,
  c.id,
  s.id,
  2,
  'https://coolors.co',
  true,
  now() - interval '4 days'
from public.categories c, public.series s
where c.slug = 'design-systems' and s.slug = 'zero-bloat-creator-stack'
on conflict (slug) do nothing;

insert into public.resources (type, title, slug, summary, body, steps, category_id, series_id, day_number, external_url, published, published_at)
select
  'download',
  'Keycap Button CSS & SVG Kit',
  'keycap-button-css-svg-kit',
  'Tactile 3D keycap button styles and vector templates ready to drop into any project.',
  '<p>Includes hover, active press states, and accessible focus rings in Royal Blue, Ink Navy, and Signal Lime.</p>',
  '[]'::jsonb,
  c.id,
  s.id,
  3,
  'https://github.com',
  true,
  now() - interval '1 day'
from public.categories c, public.series s
where c.slug = 'templates-kits' and s.slug = '30-days-tactile-ui'
on conflict (slug) do nothing;

insert into public.featured (title, caption, post_url, media_type, sort_order, visible)
values
  ('Tactile Keycap UI Breakdown', 'How to design physical-feeling buttons on the web.', 'https://instagram.com/likith.creates', 'reel', 1, true),
  ('5 Tools I Open Every Morning', 'Zero-bloat creator stack for shipping daily.', 'https://instagram.com/likith.creates', 'carousel', 2, true)
on conflict do nothing;
