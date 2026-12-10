drop index if exists public.cineprime_trailers_owner_top20_idx;
drop index if exists public.cineprime_trailers_owner_year_top10_idx;
create index if not exists mtv_love_video_links_added_by_idx
  on public.mtv_love_video_links (added_by);
drop table if exists public.cineprime_mtv_tracks;
