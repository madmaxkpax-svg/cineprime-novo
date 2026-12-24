create extension if not exists pg_cron with schema pg_catalog;

create table if not exists public.cineprime_resource_health_snapshots (
  id bigint generated always as identity primary key,
  captured_at timestamptz not null default now(),
  storage_objects bigint not null default 0,
  storage_bytes bigint not null default 0,
  public_table_bytes bigint not null default 0,
  films_count bigint not null default 0,
  carousel_rows bigint not null default 0,
  music_rows bigint not null default 0,
  open_quality_findings bigint not null default 0,
  details jsonb not null default '{}'::jsonb
);
create index if not exists idx_cineprime_resource_health_captured
  on public.cineprime_resource_health_snapshots(captured_at desc);

alter table public.cineprime_resource_health_snapshots enable row level security;
drop policy if exists cineprime_resource_health_admin_read on public.cineprime_resource_health_snapshots;
create policy cineprime_resource_health_admin_read
  on public.cineprime_resource_health_snapshots for select to authenticated
  using (exists (select 1 from public.cineprime_intelligence_admins a
    where a.user_id=(select auth.uid()) and a.active=true));
revoke all on public.cineprime_resource_health_snapshots from anon,authenticated;
grant select on public.cineprime_resource_health_snapshots to authenticated;
grant all on public.cineprime_resource_health_snapshots to service_role;

create or replace function public.cineprime_capture_resource_health()
returns void language plpgsql security definer set search_path=''
as $$
declare
  v_objects bigint; v_storage_bytes bigint; v_table_bytes bigint;
  v_films bigint; v_carousel bigint; v_music bigint; v_findings bigint;
  v_prev_storage bigint; v_prev_tables bigint; v_alerts jsonb := '[]'::jsonb;
begin
  select count(*),coalesce(sum(coalesce((metadata->>'size')::bigint,0)),0)
    into v_objects,v_storage_bytes from storage.objects
    where bucket_id in ('cineprime-wallpapers','cineprime-carousel','cineprime-capas');
  select coalesce(sum(pg_total_relation_size(c.oid)),0) into v_table_bytes
    from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relkind in ('r','m');
  select count(*) into v_films from public.filmes;
  select count(*) into v_carousel from public.cineprime_carousel_images;
  select count(*) into v_music from public.cineprime_music_tracks;
  select count(*) into v_findings from public.cineprime_quality_findings where status='open';
  select storage_bytes,public_table_bytes into v_prev_storage,v_prev_tables
    from public.cineprime_resource_health_snapshots order by captured_at desc limit 1;
  if v_prev_storage is not null and v_storage_bytes-v_prev_storage > 52428800 then
    v_alerts := v_alerts || jsonb_build_array('Storage cresceu mais de 50 MB desde a última medição.');
  end if;
  if v_prev_tables is not null and v_table_bytes-v_prev_tables > 26214400 then
    v_alerts := v_alerts || jsonb_build_array('Tabelas públicas cresceram mais de 25 MB desde a última medição.');
  end if;
  if v_objects > 500 then
    v_alerts := v_alerts || jsonb_build_array('Storage ultrapassou 500 objetos; revisar duplicatas e arquivos órfãos.');
  end if;
  insert into public.cineprime_resource_health_snapshots
    (storage_objects,storage_bytes,public_table_bytes,films_count,carousel_rows,music_rows,open_quality_findings,details)
  values (v_objects,v_storage_bytes,v_table_bytes,v_films,v_carousel,v_music,v_findings,
    jsonb_build_object('measured_at',now(),'alerts',v_alerts,
      'growth_storage_bytes',case when v_prev_storage is null then 0 else v_storage_bytes-v_prev_storage end,
      'growth_public_table_bytes',case when v_prev_tables is null then 0 else v_table_bytes-v_prev_tables end,
      'buckets',jsonb_build_array('cineprime-wallpapers','cineprime-carousel','cineprime-capas')));
end;
$$;
revoke all on function public.cineprime_capture_resource_health() from public,anon,authenticated;
grant execute on function public.cineprime_capture_resource_health() to postgres,service_role;
select cron.unschedule(jobid) from cron.job where jobname='cineprime-daily-resource-check';
select cron.schedule('cineprime-daily-resource-check','0 9 * * *','select public.cineprime_capture_resource_health();');
select public.cineprime_capture_resource_health();
