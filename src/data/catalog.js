/**
 * TMDB API integration for real movie/series data.
 * Docs: https://developer.themoviedb.org/reference/intro/getting-started
 *
 * Requires VITE_TMDB_API_KEY in .env (API key auth).
 */

const TMDB_BASE = "https://api.themoviedb.org/3";
const IMAGE_BASE = "https://image.tmdb.org/t/p";
const POPULAR_PAGES = 3; // fetch 3 pages of popular movies + TV

const API_KEY = import.meta.env.VITE_TMDB_API_KEY || "";

let loadedTitles = {};
let titlesLoaded = false;
let loadingPromise = null;

let searchCache = {};

function tmdbHeaders() {
  if (!API_KEY) return {};
  // TMDB v4 access tokens start with "eyJ"; v3 keys are passed as api_key query param
  if (API_KEY.startsWith("eyJ")) {
    return { "Authorization": `Bearer ${API_KEY}` };
  }
  return {};
}

/** Normalize a TMDB movie result into our catalog shape. */
function normalizeMovie(item) {
  if (!item) return null;
  const posterPath = item.poster_path;
  const year = item.release_date ? new Date(item.release_date).getFullYear() : new Date().getFullYear();
  const id = `tmdb-movie-${item.id}`;

  const backdropPath = item.backdrop_path;
  return {
    id,
    title: item.title || "Untitled",
    type: "Movie",
    genres: item.genre_ids ? genreNames(item.genre_ids) : [],
    runtime: formatRuntime(item.runtime || 0),
    runtimeMinutes: item.runtime || 0,
    year,
    rating: item.vote_average || null,
    imdb: null,
    language: item.original_language || "EN",
    overview: item.overview || "No overview available.",
    photo: posterPath ? `${IMAGE_BASE}/w500${posterPath}` : "",
    backdrop: backdropPath ? `${IMAGE_BASE}/w1280${backdropPath}` : "",
    focus: "50% 40%",
    tint: "rgba(180, 180, 180, 0.2)",
    art: { tone: "neutral", lines: [], size: 28 },
  };
}

/** Normalize a TMDB TV result into our catalog shape. */
function normalizeTv(item) {
  if (!item) return null;
  const posterPath = item.poster_path;
  const backdropPath = item.backdrop_path;
  const year = item.first_air_date ? new Date(item.first_air_date).getFullYear() : new Date().getFullYear();
  const id = `tmdb-tv-${item.id}`;

  return {
    id,
    title: item.name || "Untitled",
    type: "Series",
    genres: item.genre_ids ? genreNames(item.genre_ids) : [],
    runtime: formatRuntime(item.episode_run_time?.[0] || 0),
    runtimeMinutes: item.episode_run_time?.[0] || 0,
    year,
    rating: item.vote_average || null,
    imdb: null,
    language: item.original_language || "EN",
    overview: item.overview || "No overview available.",
    photo: posterPath ? `${IMAGE_BASE}/w500${posterPath}` : "",
    backdrop: backdropPath ? `${IMAGE_BASE}/w1280${backdropPath}` : "",
    focus: "50% 40%",
    tint: "rgba(180, 180, 180, 0.2)",
    art: { tone: "neutral", lines: [], size: 28 },
  };
}

/** Map TMDB genre IDs to names (subset of common ones). */
const GENRE_MAP = {
  28: "Action", 12: "Adventure", 16: "Animation", 35: "Comedy", 80: "Crime",
  99: "Documentary", 18: "Drama", 10751: "Family", 14: "Fantasy", 36: "History",
  27: "Horror", 10402: "Music", 9648: "Mystery", 10749: "Romance", 878: "Sci-Fi",
  10770: "TV Movie", 53: "Thriller", 10752: "War", 37: "Western",
  10759: "Action & Adventure", 10762: "Kids", 10763: "News", 10764: "Reality",
  10765: "Sci-Fi & Fantasy", 10766: "Soap", 10767: "Talk", 10768: "War & Politics",
};

function genreNames(ids) {
  return ids.map((id) => GENRE_MAP[id] || `Genre ${id}`).filter(Boolean);
}

/** Format runtime minutes as "Xh Ym" or "Xm". Returns null when unknown. */
export function formatRuntime(totalMinutes) {
  const minutes = Math.max(0, Math.round(totalMinutes));
  if (minutes === 0) return null;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours && rest) return `${hours}h ${rest}m`;
  if (hours) return `${hours}h`;
  return `${rest}m`;
}

/** Format remaining runtime based on progress. */
export function remainingLabel(totalMinutes, progress) {
  const left = Math.max(1, Math.round(totalMinutes * (1 - progress)));
  return `${formatRuntime(left)} left`;
}

/** Fetch movie/title logos from TMDB for transparent logo images. */
export async function getMovieLogos(movieId) {
  if (!API_KEY) return [];
  const tmdbId = movieId.replace("tmdb-movie-", "");
  try {
    const data = await fetchTmdb(`/movie/${tmdbId}/images`, { include_image_language: "en,null" });
    return (data.logos || [])
      .map((l) => ({
        url: l.file_path ? `${IMAGE_BASE}/w500${l.file_path}` : "",
        width: l.width,
        height: l.height,
      }))
      .filter((l) => l.url);
  } catch (err) {
    console.error(`[catalog] Failed to fetch movie logos ${movieId}:`, err.message);
    return [];
  }
}

/** Fetch a TMDB endpoint. */
async function fetchTmdb(path, params = {}) {
  if (!API_KEY) throw new Error("TMDB API key not configured. Set VITE_TMDB_API_KEY in .env");
  const qs = new URLSearchParams({ ...params, api_key: API_KEY, language: "en-US" });
  const url = `${TMDB_BASE}${path}?${qs.toString()}`;
  const response = await fetch(url, { cache: "force-cache" });
  if (!response.ok) throw new Error(`TMDB ${response.status}`);
  return response.json();
}

/** Load a broad catalog from TMDB popular movies + TV shows. */
export async function loadCatalog() {
  if (titlesLoaded) return;
  if (loadingPromise) return loadingPromise;

  loadingPromise = (async () => {
    const seen = new Set();
    const titles = {};

    // Load popular movies across multiple pages
    for (let page = 1; page <= POPULAR_PAGES; page++) {
      try {
        const data = await fetchTmdb("/movie/popular", { page });
        for (const item of data.results || []) {
          const norm = normalizeMovie(item);
          if (!norm || seen.has(norm.id)) continue;
          seen.add(norm.id);
          titles[norm.id] = norm;
        }
      } catch (err) {
        console.error(`[catalog] Failed to load popular movies page ${page}:`, err.message);
      }
    }

    // Load popular TV shows across multiple pages
    for (let page = 1; page <= POPULAR_PAGES; page++) {
      try {
        const data = await fetchTmdb("/tv/popular", { page });
        for (const item of data.results || []) {
          const norm = normalizeTv(item);
          if (!norm || seen.has(norm.id)) continue;
          seen.add(norm.id);
          titles[norm.id] = norm;
        }
      } catch (err) {
        console.error(`[catalog] Failed to load popular TV page ${page}:`, err.message);
      }
    }

    // Preload movie logos so Details page shows them instantly (no flash)
    const movieIds = Object.keys(titles).filter((id) => titles[id].type === "Movie");
    await Promise.allSettled(
      movieIds.map(async (id) => {
        const logos = await getMovieLogos(id);
        if (logos.length) titles[id].logo = logos[0].url;
      }),
    );

    loadedTitles = titles;
    titlesLoaded = true;
    console.log(`[catalog] Loaded ${Object.keys(titles).length} titles from TMDB`);
  })();

  return loadingPromise;
}

/** Search TMDB multi (movies + TV) for a specific query. */
export async function searchCatalog(query) {
  const trimmed = query.trim();
  if (!trimmed) return Object.values(loadedTitles);

  const cacheKey = trimmed.toLowerCase();
  if (searchCache[cacheKey]) return searchCache[cacheKey];

  try {
    const data = await fetchTmdb("/search/multi", { query: trimmed });
    const normalized = [];
    const seenIds = new Set();

    for (const item of data.results || []) {
      // media_type can be "movie", "tv", or "person" — skip people
      if (item.media_type === "movie") {
        const norm = normalizeMovie(item);
        if (norm && !seenIds.has(norm.id)) {
          seenIds.add(norm.id);
          normalized.push(norm);
        }
      } else if (item.media_type === "tv") {
        const norm = normalizeTv(item);
        if (norm && !seenIds.has(norm.id)) {
          seenIds.add(norm.id);
          normalized.push(norm);
        }
      }
    }

    // Merge into main catalog so Details/Watch can find them by ID
    for (const item of normalized) {
      loadedTitles[item.id] = item;
    }

    searchCache[cacheKey] = normalized;
    return normalized;
  } catch (err) {
    console.error(`[catalog] Search failed for "${trimmed}":`, err.message);
    return Object.values(loadedTitles).filter((t) =>
      t.title.toLowerCase().includes(trimmed.toLowerCase())
    );
  }
}

/** Get a title by ID. */
export function getTitle(id) {
  return loadedTitles[id] || null;
}

/** Get all loaded titles. */
export function getTitles() {
  return Object.values(loadedTitles);
}

/** Get titles grouped by type. */
export function titlesByType() {
  return Object.values(loadedTitles).reduce(
    (acc, t) => {
      (acc[t.type] = acc[t.type] || []).push(t);
      return acc;
    },
    {}
  );
}

/** Export the currently loaded titles. */
export const titles = Object.values(loadedTitles);

/** Export IDs by category for Home row filtering. */
export function getIdsByType(type) {
  return Object.values(loadedTitles)
    .filter((t) => t.type === type)
    .map((t) => t.id);
}

/** Export featured IDs (first N movies). */
export function getFeaturedIds(count = 7) {
  const movies = Object.values(loadedTitles).filter((t) => t.type === "Movie");
  return movies.slice(0, count).map((t) => t.id);
}

/** Export trending movie IDs. */
export function getTrendingMovieIds(count = 12) {
  const movies = Object.values(loadedTitles).filter((t) => t.type === "Movie");
  return movies.slice(0, count).map((t) => t.id);
}

/** Export trending series IDs. */
export function getTrendingSeriesIds(count = 10) {
  const series = Object.values(loadedTitles).filter((t) => t.type === "Series");
  return series.slice(0, count).map((t) => t.id);
}

/** Export documentary IDs. */
export function getDocumentaryIds(count = 8) {
  const docs = Object.values(loadedTitles).filter((t) => t.type === "Documentary");
  return docs.slice(0, count).map((t) => t.id);
}

/** Get poster image URL for a catalog item. Returns null when no poster exists. */
export function imageFor(item, width = 1400) {
  if (!item) return null;
  if (item.photo && item.photo.startsWith("http")) return item.photo;
  return null;
}

/** Get backdrop (background) image URL for a catalog item. Returns null when no backdrop exists. */
export function backdropFor(item, width = 1280) {
  if (!item) return null;
  if (item.backdrop && item.backdrop.startsWith("http")) return item.backdrop;
  return null;
}

/** Filter titles by IDs. */
export function titlesByIds(ids) {
  return ids.map((id) => loadedTitles[id]).filter(Boolean);
}

/** Get next title ID in rotation. */
export function nextTitleId(currentId) {
  const order = [...getTrendingMovieIds(), ...getTrendingSeriesIds(), ...getDocumentaryIds()];
  const index = order.indexOf(currentId);
  if (index === -1) return order[0];
  return order[(index + 1) % order.length];
}

/** Fetch movie details including credits (cast/crew). */
export async function getMovieDetails(movieId) {
  if (!API_KEY) return null;
  const tmdbId = movieId.replace("tmdb-movie-", "");
  try {
    const data = await fetchTmdb(`/movie/${tmdbId}`);
    const credits = await fetchTmdb(`/movie/${tmdbId}/credits`);
    const director = credits.crew?.find((c) => c.job === "Director");
    const writer = credits.crew?.find(
      (c) => c.job === "Writer" || c.job === "Screenwriter" || c.job === "Creator",
    );
    const cast = (credits.cast || [])
      .map((c) => ({ ...c, character: c.character || "" }));

    return {
      ...data,
      director,
      writer,
      cast,
    };
  } catch (err) {
    console.error(`[catalog] Failed to fetch movie details ${movieId}:`, err.message);
    return null;
  }
}

/** Fetch TV show details including seasons and cast/crew. */
export async function getTvDetails(tvId) {
  if (!API_KEY) return null;
  const tmdbId = tvId.replace("tmdb-tv-", "");
  try {
    const data = await fetchTmdb(`/tv/${tmdbId}`);
    const credits = await fetchTmdb(`/tv/${tmdbId}/credits`);
    const director = credits.crew?.find((c) => c.job === "Creator");
    const writer = credits.crew?.find(
      (c) => c.job === "Writer" || c.job === "Screenwriter",
    );
    const cast = (credits.cast || [])
      .map((c) => ({ ...c, character: c.character || "" }));

    const seasons = (data.seasons || [])
      .map((s) => ({
        id: s.id,
        seasonNumber: s.season_number,
        episodeCount: s.episode_count,
        posterPath: s.poster_path,
      }))
      .sort((a, b) => a.seasonNumber - b.seasonNumber);

    return {
      ...data,
      director,
      writer,
      cast,
      seasons,
    };
  } catch (err) {
    console.error(`[catalog] Failed to fetch TV details ${tvId}:`, err.message);
    return null;
  }
}

/** Fetch episode details for a TV show season. */
export async function getSeasonEpisodes(tvId, seasonNumber) {
  if (!API_KEY) return [];
  const tmdbId = tvId.replace("tmdb-tv-", "");
  try {
    const data = await fetchTmdb(`/tv/${tmdbId}/season/${seasonNumber}`);
    return (data.episodes || [])
      .map((e) => ({
        id: `tmdb-tv-${tvId}-episode-${e.id}`,
        season: e.season_number,
        episode: e.episode_number,
        title: e.name,
        overview: e.overview,
        runtime: formatRuntime(e.runtime || 0),
        airDate: e.air_date,
        stillPath: e.still_path ? `${IMAGE_BASE}/w300${e.still_path}` : "",
      }))
      .sort((a, b) => a.episode - b.episode);
  } catch (err) {
    console.error(`[catalog] Failed to fetch season ${seasonNumber} episodes for TV ${tvId}:`, err.message);
    return [];
  }
}

/** Fetch all episodes for a TV show, grouped by season. */
export async function getAllSeasonEpisodes(tvId) {
  if (!API_KEY) return [];
  const tmdbId = tvId.replace("tmdb-tv-", "");
  try {
    const data = await fetchTmdb(`/tv/${tmdbId}/aggregate_credits`);
    const seasonMap = {};

    // Fetch each season's episodes
    for (const season of (data.seasons || []).sort((a, b) => a.seasonNumber - b.seasonNumber)) {
      const eps = await getSeasonEpisodes(tvId, season.seasonNumber);
      if (eps.length > 0) {
        seasonMap[season.seasonNumber] = eps;
      }
    }

    return seasonMap;
  } catch (err) {
    console.error(`[catalog] Failed to fetch all season episodes for TV ${tvId}:`, err.message);
    return {};
  }
}

export default { loadCatalog, searchCatalog, getTitle, getTitles, titlesByIds, imageFor, formatRuntime, nextTitleId, getMovieDetails, getTvDetails, getSeasonEpisodes, getAllSeasonEpisodes };
