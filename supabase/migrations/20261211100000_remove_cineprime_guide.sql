create or replace function public.cineprime_backup_sync_sequences()
returns void
language plpgsql
security definer
set search_path to 'pg_catalog', 'public'
as $function$
declare next_id bigint; has_rows boolean;
begin
 if auth.uid() is distinct from '88d18d5c-eec2-48df-8008-80ae18f4af64'::uuid then
  raise exception 'Apenas o administrador do CinePrime pode executar esta operação.';
 end if;
 select coalesce(max(id),1),count(*)>0 into next_id,has_rows from public.filmes;
 perform setval(pg_get_serial_sequence('public.filmes','id'),next_id,has_rows);
end;
$function$;
drop table if exists public.guia_status_usuario cascade;
drop table if exists public.guia_historico_exibicoes cascade;
drop table if exists public.guia_catalogo cascade;
