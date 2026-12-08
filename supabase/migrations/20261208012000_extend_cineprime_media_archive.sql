-- Amplia o Arquivo permanente do CinePrime para pastas/temas e deduplicação.
alter table public.cineprime_media_archive
  add column if not exists collection_name text not null default 'Arquivo geral',
  add column if not exists content_hash text,
  add column if not exists settings_snapshot jsonb not null default '{}'::jsonb;

create index if not exists cineprime_media_archive_hash_idx
  on public.cineprime_media_archive(owner_id, content_hash)
  where content_hash is not null;

create index if not exists cineprime_media_archive_collection_idx
  on public.cineprime_media_archive(owner_id, collection_name, created_at desc);
