-- Full CinePrime backup/restore support.
-- The singleton access-control record contains only the visitor-password hash;
-- these policies restrict it to the primary CinePrime administrator.
drop policy if exists "CinePrime admin can restore guide catalog" on public.guia_catalogo;
create policy "CinePrime admin can restore guide catalog"
  on public.guia_catalogo for all to authenticated
  using ((select auth.uid()) = '88d18d5c-eec2-48df-8008-80ae18f4af64'::uuid)
  with check ((select auth.uid()) = '88d18d5c-eec2-48df-8008-80ae18f4af64'::uuid);

drop policy if exists "CinePrime admin can backup access control" on public.cineprime_access_control;
create policy "CinePrime admin can backup access control"
  on public.cineprime_access_control for all to authenticated
  using ((select auth.uid()) = '88d18d5c-eec2-48df-8008-80ae18f4af64'::uuid)
  with check ((select auth.uid()) = '88d18d5c-eec2-48df-8008-80ae18f4af64'::uuid);

create or replace function public.cineprime_backup_sync_sequences()
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  next_id bigint;
  has_rows boolean;
begin
  if auth.uid() is distinct from '88d18d5c-eec2-48df-8008-80ae18f4af64'::uuid then
    raise exception 'Apenas o administrador do CinePrime pode executar esta operação.';
  end if;

  select coalesce(max(id), 1), count(*) > 0 into next_id, has_rows from public.filmes;
  perform setval(pg_get_serial_sequence('public.filmes','id'), next_id, has_rows);

  select coalesce(max(id), 1), count(*) > 0 into next_id, has_rows from public.guia_catalogo;
  perform setval(pg_get_serial_sequence('public.guia_catalogo','id'), next_id, has_rows);
end;
$$;

revoke all on function public.cineprime_backup_sync_sequences() from public;
revoke all on function public.cineprime_backup_sync_sequences() from anon;
grant execute on function public.cineprime_backup_sync_sequences() to authenticated;

grant select, insert, update on public.cineprime_access_control to authenticated;
grant update on public.guia_catalogo to authenticated;
grant update on public.guia_historico_exibicoes to authenticated;

drop policy if exists "CinePrime admin can restore watch history" on public.guia_historico_exibicoes;
create policy "CinePrime admin can restore watch history"
  on public.guia_historico_exibicoes for update to authenticated
  using ((select auth.uid()) = '88d18d5c-eec2-48df-8008-80ae18f4af64'::uuid)
  with check ((select auth.uid()) = '88d18d5c-eec2-48df-8008-80ae18f4af64'::uuid);
