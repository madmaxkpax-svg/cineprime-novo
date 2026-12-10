drop policy if exists cineprime_config_visuais_insert on public.cineprime_configuracoes_visuais;
create policy cineprime_config_visuais_insert on public.cineprime_configuracoes_visuais
for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists cineprime_config_visuais_select on public.cineprime_configuracoes_visuais;
create policy cineprime_config_visuais_select on public.cineprime_configuracoes_visuais
for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists cineprime_config_visuais_update on public.cineprime_configuracoes_visuais;
create policy cineprime_config_visuais_update on public.cineprime_configuracoes_visuais
for update to authenticated using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "Owners manage CinePrime music playlists" on public.cineprime_music_tracks;
drop policy if exists "Owners insert CinePrime music playlists" on public.cineprime_music_tracks;
drop policy if exists "Owners update CinePrime music playlists" on public.cineprime_music_tracks;
drop policy if exists "Owners delete CinePrime music playlists" on public.cineprime_music_tracks;
create policy "Owners insert CinePrime music playlists" on public.cineprime_music_tracks
for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "Owners update CinePrime music playlists" on public.cineprime_music_tracks
for update to authenticated using (owner_id = (select auth.uid()))
with check (owner_id = (select auth.uid()));
create policy "Owners delete CinePrime music playlists" on public.cineprime_music_tracks
for delete to authenticated using (owner_id = (select auth.uid()));

drop policy if exists "Users manage own podcast episodes" on public.cineprime_podcast_library;
create policy "Users manage own podcast episodes" on public.cineprime_podcast_library
for all to authenticated using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "Users manage own podcast settings" on public.cineprime_podcast_settings;
create policy "Users manage own podcast settings" on public.cineprime_podcast_settings
for all to authenticated using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "Usuário atualiza suas preferências CinePrime" on public.cineprime_preferencias;
create policy "Usuário atualiza suas preferências CinePrime" on public.cineprime_preferencias
for update to authenticated using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "Usuário insere suas preferências CinePrime" on public.cineprime_preferencias;
create policy "Usuário insere suas preferências CinePrime" on public.cineprime_preferencias
for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Usuário lê suas preferências CinePrime" on public.cineprime_preferencias;
create policy "Usuário lê suas preferências CinePrime" on public.cineprime_preferencias
for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "CinePrime - cadastro privado" on public.filmes;
create policy "CinePrime - cadastro privado" on public.filmes
for insert to authenticated
with check ((select auth.uid()) = '88d18d5c-eec2-48df-8008-80ae18f4af64'::uuid);

drop policy if exists "CinePrime - edição privada" on public.filmes;
create policy "CinePrime - edição privada" on public.filmes
for update to authenticated
using ((select auth.uid()) = '88d18d5c-eec2-48df-8008-80ae18f4af64'::uuid)
with check ((select auth.uid()) = '88d18d5c-eec2-48df-8008-80ae18f4af64'::uuid);

drop policy if exists "CinePrime - exclusão privada" on public.filmes;
create policy "CinePrime - exclusão privada" on public.filmes
for delete to authenticated
using ((select auth.uid()) = '88d18d5c-eec2-48df-8008-80ae18f4af64'::uuid);

drop policy if exists "CinePrime - leitura privada" on public.filmes;
create policy "CinePrime - leitura privada" on public.filmes
for select to authenticated
using ((select auth.uid()) = '88d18d5c-eec2-48df-8008-80ae18f4af64'::uuid);

drop policy if exists "CinePrime admin manages MTV channels" on public.cineprime_mtv_channels;
drop policy if exists "CinePrime admin inserts MTV channels" on public.cineprime_mtv_channels;
drop policy if exists "CinePrime admin updates MTV channels" on public.cineprime_mtv_channels;
drop policy if exists "CinePrime admin deletes MTV channels" on public.cineprime_mtv_channels;
create policy "CinePrime admin inserts MTV channels" on public.cineprime_mtv_channels
for insert to authenticated
with check ((select auth.uid()) = '88d18d5c-eec2-48df-8008-80ae18f4af64'::uuid);
create policy "CinePrime admin updates MTV channels" on public.cineprime_mtv_channels
for update to authenticated
using ((select auth.uid()) = '88d18d5c-eec2-48df-8008-80ae18f4af64'::uuid)
with check ((select auth.uid()) = '88d18d5c-eec2-48df-8008-80ae18f4af64'::uuid);
create policy "CinePrime admin deletes MTV channels" on public.cineprime_mtv_channels
for delete to authenticated
using ((select auth.uid()) = '88d18d5c-eec2-48df-8008-80ae18f4af64'::uuid);

drop policy if exists "CinePrime admin manages podcast sources" on public.cineprime_podcast_sources;
drop policy if exists "CinePrime admin inserts podcast sources" on public.cineprime_podcast_sources;
drop policy if exists "CinePrime admin updates podcast sources" on public.cineprime_podcast_sources;
drop policy if exists "CinePrime admin deletes podcast sources" on public.cineprime_podcast_sources;
create policy "CinePrime admin inserts podcast sources" on public.cineprime_podcast_sources
for insert to authenticated
with check ((select auth.uid()) = '88d18d5c-eec2-48df-8008-80ae18f4af64'::uuid);
create policy "CinePrime admin updates podcast sources" on public.cineprime_podcast_sources
for update to authenticated
using ((select auth.uid()) = '88d18d5c-eec2-48df-8008-80ae18f4af64'::uuid)
with check ((select auth.uid()) = '88d18d5c-eec2-48df-8008-80ae18f4af64'::uuid);
create policy "CinePrime admin deletes podcast sources" on public.cineprime_podcast_sources
for delete to authenticated
using ((select auth.uid()) = '88d18d5c-eec2-48df-8008-80ae18f4af64'::uuid);

revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
