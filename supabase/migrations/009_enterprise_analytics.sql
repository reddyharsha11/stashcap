-- Enterprise Analytics columns on public.events (privacy-conscious, no PII)
alter table public.events
  drop constraint if exists events_event_type_check;

alter table public.events
  add constraint events_event_type_check
  check (event_type in ('view', 'preview', 'download', 'outbound_click', 'cta_click'));

alter table public.events
  add column if not exists visitor_id text,
  add column if not exists is_returning boolean not null default false,
  add column if not exists referrer_host text,
  add column if not exists source_platform text not null default 'Direct',
  add column if not exists utm_source text,
  add column if not exists utm_medium text,
  add column if not exists utm_campaign text,
  add column if not exists utm_term text,
  add column if not exists utm_content text,
  add column if not exists section text,
  add column if not exists cta_label text;

create index if not exists idx_events_source on public.events(source_platform, created_at desc);
create index if not exists idx_events_campaign on public.events(utm_campaign, created_at desc);
create index if not exists idx_events_visitor on public.events(visitor_id);

notify pgrst, 'reload schema';
