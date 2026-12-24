import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

// Cache shared by warm Edge Function isolates for six hours.
let genreListsCache: { expiresAt: number; value: any } | null = null;
let genreListsPending: Promise<any> | null = null;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);
  const token = Deno.env.get("TMDB_API_READ_ACCESS_TOKEN");
  if (!token) return json({ error: "TMDB_API_READ_ACCESS_TOKEN não configurado nos secrets do Supabase." }, 503);

  try {
    const body = await req.json();
    const action = String(body.action || "search");
    const type = String(body.type || "all");
    const page = Math.min(500, Math.max(1, Number(body.page) || 1));
    const language = "pt-BR";
    const headers = { Authorization: `Bearer ${token}`, accept: "application/json" };
    const fetchTmdb = async (path: string, params: Record<string, string> = {}) => {
      const url = new URL(`https://api.themoviedb.org/3/${path}`);
      Object.entries({ language, ...params }).forEach(([k, v]) => url.searchParams.set(k, v));
      const response = await fetch(url, { headers });
      if (!response.ok) throw new Error(`TMDB respondeu HTTP ${response.status} em ${path}`);
      return await response.json();
    };
    const genreLists = async () => {
      if (genreListsCache && genreListsCache.expiresAt > Date.now()) return genreListsCache.value;
      if (genreListsPending) return await genreListsPending;
      genreListsPending = (async () => {
        const [movies, shows] = await Promise.all([
          fetchTmdb("genre/movie/list"),
          fetchTmdb("genre/tv/list"),
        ]);
        const value = {
          movie: Object.fromEntries((movies.genres || []).map((g: any) => [g.id, g.name])),
          tv: Object.fromEntries((shows.genres || []).map((g: any) => [g.id, g.name])),
        };
        genreListsCache = { value, expiresAt: Date.now() + 6 * 60 * 60 * 1000 };
        return value;
      })();
      try { return await genreListsPending; }
      finally { genreListsPending = null; }
    };
    const mapItems = (items: any[], media: string, genres: Record<number, string>) => items.map((item: any) => ({
      fonte: "TMDB",
      fonte_id: `${media === "movie" ? "movie" : "tv"}:${item.id}`,
      tipo: media === "movie" ? "Filme" : "Série",
      titulo: item.title || item.name || "",
      titulo_original: item.original_title || item.original_name || "",
      ano_inicio: Number((item.release_date || item.first_air_date || "").slice(0, 4)) || null,
      ano_fim: null,
      generos: (item.genre_ids || []).map((id: number) => genres[id]).filter(Boolean),
      sinopse: item.overview || "",
      poster_url: item.poster_path ? `https://image.tmdb.org/t/p/w342${item.poster_path}` : null,
      backdrop_url: item.backdrop_path ? `https://image.tmdb.org/t/p/w1280${item.backdrop_path}` : null,
      elenco: [],
      diretor: null,
      pais: null,
    })).filter((item: any) => item.titulo);

    if (action === "videos") {
      const media = type === "series" || type === "tv" ? "tv" : "movie";
      const tmdbId = String(body.tmdb_id || "").trim();
      if (!/^[0-9]+$/.test(tmdbId)) return json({ error: "Informe um identificador TMDB válido." }, 400);
      const videoData = await fetchTmdb(`${media}/${tmdbId}/videos`);
      const videos = (videoData.results || [])
        .filter((video: any) => video.site === "YouTube" && video.key && ["Trailer", "Teaser"].includes(video.type))
        .sort((a: any, b: any) =>
          Number(Boolean(b.official)) - Number(Boolean(a.official)) ||
          Number(b.type === "Trailer") - Number(a.type === "Trailer") ||
          Number(b.iso_639_1 === "pt") - Number(a.iso_639_1 === "pt") ||
          Number(b.iso_639_1 === "en") - Number(a.iso_639_1 === "en")
        )
        .map((video: any) => ({
          key: video.key,
          name: video.name || "Trailer",
          type: video.type,
          official: Boolean(video.official),
          language: video.iso_639_1 || "",
          published_at: video.published_at || null,
          url: `https://www.youtube.com/watch?v=${video.key}`,
        }));
      return json({ results: videos });
    }

    if (action === "search") {
      const query = String(body.query || "").trim();
      if (!query) return json({ error: "Digite um título para pesquisar." }, 400);
      const types = type === "all" ? ["movie", "tv"] : [type === "series" ? "tv" : "movie"];
      const [lists, ...results] = await Promise.all([
        genreLists(),
        ...types.map((t) => fetchTmdb(`search/${t}`, { query, page: String(page), include_adult: "false" })),
      ]);
      const items = results.flatMap((result: any, index: number) => mapItems(result.results || [], types[index], lists[types[index]]));
      return json({ results: items, page, total_pages: Math.max(0, ...results.map((r: any) => r.total_pages || 0)) });
    }

    if (action === "discover") {
      const media = type === "series" || type === "tv" ? "tv" : "movie";
      const sort = String(body.sort || (media === "tv" ? "first_air_date.desc" : "primary_release_date.desc"));
      const year = String(body.year || "");
      const yearFrom = String(body.year_from || "");
      const yearTo = String(body.year_to || "");
      const params: Record<string, string> = { page: String(page), sort_by: sort, include_adult: "false" };
      if (/^[0-9]{4}$/.test(year)) {
        params[media === "movie" ? "primary_release_year" : "first_air_date_year"] = year;
      } else {
        const lowerKey = media === "movie" ? "primary_release_date.gte" : "first_air_date.gte";
        const upperKey = media === "movie" ? "primary_release_date.lte" : "first_air_date.lte";
        if (/^[0-9]{4}$/.test(yearFrom)) params[lowerKey] = yearFrom + "-01-01";
        if (/^[0-9]{4}$/.test(yearTo)) params[upperKey] = yearTo + "-12-31";
      }
      const minVotes = Number(body.min_votes || 0);
      if (Number.isInteger(minVotes) && minVotes > 0 && minVotes <= 100000) {
        params["vote_count.gte"] = String(minVotes);
      }
      const resultPair = await Promise.all([genreLists(), fetchTmdb("discover/" + media, params)]);
      const lists = resultPair[0];
      const result = resultPair[1];
      return json({ results: mapItems(result.results || [], media, lists[media]), page, total_pages: result.total_pages || 0, total_results: result.total_results || 0 });
    }
    return json({ error: "Ação não reconhecida." }, 400);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Falha ao consultar TMDB." }, 502);
  }
});