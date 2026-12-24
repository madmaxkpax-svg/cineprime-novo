-- CinePrime Intelligence bootstrap schema
-- Applied to Supabase project ajfqoixqewykognhzgls on 2026-12-24.
-- RLS: authenticated users may read only if explicitly registered as an active admin.
-- Writes are reserved for service_role / Edge Functions.

create table if not exists public.cineprime_intelligence_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id)
);

create table if not exists public.cineprime_intelligence_sources (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  source_type text not null check (source_type in ('tmdb','rss','official','press_release','newsroom','manual','other')),
  base_url text not null,
  trust_tier smallint not null default 2 check (trust_tier between 1 and 3),
  enabled boolean not null default true,
  config jsonb not null default '{}'::jsonb,
  last_checked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (name, base_url)
);

create table if not exists public.cineprime_intelligence_items (
  id uuid primary key default gen_random_uuid(),
  module text not null check (module in ('radar','in_memoriam','birthday','quality')),
  item_type text not null,
  status text not null default 'pending_review'
    check (status in ('collecting','needs_verification','pending_review','approved','rejected','published','archived')),
  headline text not null,
  summary text,
  body text,
  subject_name text,
  subject_tmdb_id bigint,
  birth_date date,
  death_date date,
  event_date date,
  verification_status text not null default 'unverified'
    check (verification_status in ('unverified','insufficient','corroborated','officially_confirmed')),
  verification_notes text,
  evidence_count integer not null default 0 check (evidence_count >= 0),
  risk_flags jsonb not null default '[]'::jsonb,
  ai_model text,
  ai_payload jsonb not null default '{}'::jsonb,
  dedupe_hash text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  rejection_reason text,
  published_at timestamptz,
  published_by uuid references auth.users(id),
  created_by uuid references auth.users(id)
);

create table if not exists public.cineprime_intelligence_evidence (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.cineprime_intelligence_items(id) on delete cascade,
  source_id uuid references public.cineprime_intelligence_sources(id) on delete set null,
  source_name text not null,
  source_url text not null,
  source_type text not null,
  source_tier smallint not null default 2 check (source_tier between 1 and 3),
  source_published_at timestamptz,
  retrieved_at timestamptz not null default now(),
  excerpt text,
  is_official_confirmation boolean not null default false,
  content_hash text,
  created_at timestamptz not null default now(),
  unique (item_id, source_url)
);

create table if not exists public.cineprime_intelligence_runs (
  id uuid primary key default gen_random_uuid(),
  module text not null check (module in ('radar','quality','calendar','verification')),
  trigger_type text not null default 'manual' check (trigger_type in ('manual','cron','webhook')),
  status text not null default 'running' check (status in ('running','succeeded','partial','failed')),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  records_seen integer not null default 0,
  records_created integer not null default 0,
  records_flagged integer not null default 0,
  error_summary text,
  metrics jsonb not null default '{}'::jsonb
);

create table if not exists public.cineprime_quality_findings (
  id uuid primary key default gen_random_uuid(),
  run_id uuid references public.cineprime_intelligence_runs(id) on delete cascade,
  area text not null check (area in ('ui','catalog','images','storage','auth','sync','performance','accessibility','other')),
  severity text not null check (severity in ('info','warning','critical')),
  status text not null default 'open' check (status in ('open','accepted','fixed','ignored')),
  title text not null,
  description text not null,
  evidence jsonb not null default '{}'::jsonb,
  recommendation text,
  affected_record text,
  detected_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references auth.users(id)
);

create table if not exists public.cineprime_intelligence_jobs (
  id uuid primary key default gen_random_uuid(),
  job_key text not null unique,
  module text not null check (module in ('radar','quality','calendar','verification')),
  enabled boolean not null default true,
  cron_expression text not null,
  timezone text not null default 'America/Sao_Paulo',
  last_run_at timestamptz,
  next_run_at timestamptz,
  config jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_cp_intel_items_review on public.cineprime_intelligence_items (status, created_at desc);
create index if not exists idx_cp_intel_items_module on public.cineprime_intelligence_items (module, event_date desc);
create index if not exists idx_cp_intel_evidence_item on public.cineprime_intelligence_evidence (item_id, source_tier);
create index if not exists idx_cp_quality_findings_status on public.cineprime_quality_findings (status, severity, detected_at desc);
create index if not exists idx_cp_intel_runs_module on public.cineprime_intelligence_runs (module, started_at desc);

alter table public.cineprime_intelligence_admins enable row level security;
alter table public.cineprime_intelligence_sources enable row level security;
alter table public.cineprime_intelligence_items enable row level security;
alter table public.cineprime_intelligence_evidence enable row level security;
alter table public.cineprime_intelligence_runs enable row level security;
alter table public.cineprime_quality_findings enable row level security;
alter table public.cineprime_intelligence_jobs enable row level security;

drop policy if exists "CinePrime Intelligence admins read own membership" on public.cineprime_intelligence_admins;
create policy "CinePrime Intelligence admins read own membership"
  on public.cineprime_intelligence_admins for select to authenticated
  using (user_id = (select auth.uid()) and active = true);

do $$
declare t text;
begin
  foreach t in array array[
    'cineprime_intelligence_sources','cineprime_intelligence_items',
    'cineprime_intelligence_evidence','cineprime_intelligence_runs',
    'cineprime_quality_findings','cineprime_intelligence_jobs'
  ] loop
    execute format('drop policy if exists %I on public.%I', 'CinePrime Intelligence admins read', t);
    execute format(
      'create policy %I on public.%I for select to authenticated using (exists (select 1 from public.cineprime_intelligence_admins a where a.user_id = (select auth.uid()) and a.active = true))',
      'CinePrime Intelligence admins read', t
    );
  end loop;
end $$;

grant select on public.cineprime_intelligence_admins to authenticated;
grant select on public.cineprime_intelligence_sources to authenticated;
grant select on public.cineprime_intelligence_items to authenticated;
grant select on public.cineprime_intelligence_evidence to authenticated;
grant select on public.cineprime_intelligence_runs to authenticated;
grant select on public.cineprime_quality_findings to authenticated;
grant select on public.cineprime_intelligence_jobs to authenticated;

grant all on public.cineprime_intelligence_admins to service_role;
grant all on public.cineprime_intelligence_sources to service_role;
grant all on public.cineprime_intelligence_items to service_role;
grant all on public.cineprime_intelligence_evidence to service_role;
grant all on public.cineprime_intelligence_runs to service_role;
grant all on public.cineprime_quality_findings to service_role;
grant all on public.cineprime_intelligence_jobs to service_role;

insert into public.cineprime_intelligence_sources (name,source_type,base_url,trust_tier,config)
values
 ('TMDB API','tmdb','https://api.themoviedb.org/3',1,'{"purpose":["movie_metadata","person_birthdays","credits","change_tracking"]}'::jsonb),
 ('Deadline Film RSS','rss','https://deadline.com/v/film/feed/',2,'{"purpose":["film_industry_news"],"language":"en"}'::jsonb),
 ('Variety Newsroom','newsroom','https://variety.com/',2,'{"purpose":["film_news","interviews","industry"]}'::jsonb),
 ('The Hollywood Reporter Newsroom','newsroom','https://www.hollywoodreporter.com/',2,'{"purpose":["film_news","obituaries","industry"]}'::jsonb)
on conflict (name,base_url) do update set
 source_type=excluded.source_type,trust_tier=excluded.trust_tier,config=excluded.config,updated_at=now();

insert into public.cineprime_intelligence_jobs (job_key,module,cron_expression,timezone,config)
values
 ('radar-news-4h','radar','0 */4 * * *','America/Sao_Paulo','{"description":"Coletar notícias e lançamentos; criar rascunhos, nunca publicar."}'::jsonb),
 ('cinema-birthdays-daily','calendar','0 6 * * *','America/Sao_Paulo','{"description":"Gerar aniversários de atores e diretores para hoje e próximos sete dias."}'::jsonb),
 ('quality-audit-nightly','quality','0 3 * * *','America/Sao_Paulo','{"description":"Auditar catálogo, Storage, imagens, sincronização e logs."}'::jsonb),
 ('in-memoriam-review','verification','0 */2 * * *','America/Sao_Paulo','{"description":"Rever candidatos de falecimento; exigir evidência independente e confirmação oficial."}'::jsonb)
on conflict (job_key) do update set
 cron_expression=excluded.cron_expression,timezone=excluded.timezone,config=excluded.config,updated_at=now();
