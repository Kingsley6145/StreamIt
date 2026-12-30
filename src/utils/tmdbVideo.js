/**
 * TMDB Video utility to fetch movie/show video URLs (trailers, teasers)
 * TMDB provides YouTube keys that can be used for playback
 * Docs: https://developer.themoviedb.org/reference/movie-videos
 */

const TMDB_BASE = "https://api.themoviedb.org/3";
const API_KEY = import.meta.env.VITE_TMDB_API_KEY || "";
const KINOCHECK_BASE = "https://api.kinocheck.com";
const KINOCHECK_API_KEY = import.meta.env.VITE_KINOCHECK_API_KEY || "";

/**
 * Get video trailers from KinoCheck using TMDB ID
 * Returns array of video resources with youtube_video_id, title, thumbnail, etc.
 */
export async function fetchKinoCheckVideos(tmdbId, language = "en") {
  if (!KINOCHECK_API_KEY) {
    console.warn("KinoCheck API key not configured");
    return [];
  }

  try {
    const url = `${KINOCHECK_BASE}/trailers?tmdb_id=${tmdbId}&language=${language}`;
    const response = await fetch(url, { cache: "force-cache" });
    if (!response.ok) {
      console.warn(`KinoCheck trailers fetch failed: ${response.status}`);
      return [];
    }
    const data = await response.json();
    return data.results || [];
  } catch (err) {
    console.error("Failed to fetch KinoCheck videos:", err);
    return [];
  }
}

/**
 * Get video URLs for a movie/TV show from TMDB
 * Returns array of video objects with YouTube keys
 */
export async function fetchTMDBVideos(tmdbId, type = "movie") {
  if (!API_KEY) {
    console.warn("TMDB API key not configured");
    return [];
  }

  try {
    const endpoint = type === "tv" ? `/tv/${tmdbId}/videos` : `/movie/${tmdbId}/videos`;
    const url = `${TMDB_BASE}${endpoint}?api_key=${API_KEY}&language=en-US`;

    const response = await fetch(url, { cache: "force-cache" });
    if (!response.ok) {
      throw new Error(`TMDB videos fetch failed: ${response.status}`);
    }

    const data = await response.json();
    return data.results || [];
  } catch (err) {
    console.error("Failed to fetch TMDB videos:", err);
    return [];
  }
}

/**
 * Get the best video for playback (prefer trailers, then teasers)
 * Returns the best YouTube embed URL or null
 */
export function getBestPlaybackVideo(videos) {
  if (!videos?.length) return null;

  // Priority order for video types
  const priorities = [
    { type: "Trailer", site: "YouTube" },
    { type: "Teaser", site: "YouTube" },
    { type: "Clip", site: "YouTube" },
    { type: "Trailer", site: "Vimeo" },
    { type: "Teaser", site: "Vimeo" },
  ];

  for (const priority of priorities) {
    const match = videos.find(v => v.type === priority.type && v.site === priority.site);
    if (match) return match;
  }

  // Fallback to any YouTube video
  const youtubeVideo = videos.find(v => v.site === "YouTube");
  if (youtubeVideo) return youtubeVideo;

  return videos[0] || null;
}

/**
 * Get YouTube embed URL from video key
 */
export function getYouTubeEmbedUrl(key, options = {}) {
  const { autoplay = 1, controls = 1, modestbranding = 1, rel = 0 } = options;
  return `https://www.youtube.com/embed/${key}?autoplay=${autoplay}&controls=${controls}&modestbranding=${modestbranding}&rel=${rel}`;
}

/**
 * Get YouTube watch URL from video key
 */
export function getYouTubeWatchUrl(key) {
  return `https://www.youtube.com/watch?v=${key}`;
}

/**
 * Get the best trailer/teaser for a TMDB movie or show.
 * Returns a YouTube embed URL, or null when nothing playable is available.
 */
export async function getTrailerForItem(itemId) {
  const tmdbId = extractTMDBId(itemId);
  if (!tmdbId) return null;

  const videos = await fetchTMDBVideos(tmdbId, extractTMDBType(itemId));
  const bestVideo = getBestPlaybackVideo(videos);
  if (!bestVideo) return null;

  return getYouTubeEmbedUrl(bestVideo.key);
}

/**
 * Extract TMDB ID from our item ID format (e.g., "tmdb-movie-123" -> 123)
 */
export function extractTMDBId(itemId) {
  if (!itemId) return null;
  const match = itemId.match(/tmdb-(movie|tv)-(\d+)/);
  return match ? parseInt(match[2], 10) : null;
}

/**
 * Get TMDB media type from our item ID format
 */
export function extractTMDBType(itemId) {
  if (!itemId) return "movie";
  const match = itemId.match(/tmdb-(movie|tv)/);
  return match ? match[1] : "movie";
}

/**
 * Fetch and get best video URL for an item
 * Priority: KinoCheck trailers (YouTube embed URLs) > TMDB videos (YouTube embed URLs) > fallback to BigBuckBunny MP4
 * Returns embed URL ready for iframe, or null if no video source available
 */
export async function getItemVideoUrl(itemId) {
  const tmdbId = extractTMDBId(itemId);
  const type = extractTMDBType(itemId);

  if (!tmdbId) return null;

  // 1. Try KinoCheck first — returns YouTube video metadata with youtube_video_id
  const kinoVideos = await fetchKinoCheckVideos(tmdbId);
  if (kinoVideos?.length) {
    // Pick the first trailer (typically the official trailer)
    const kinoVideo = kinoVideos.find(v => v.categories?.includes("Trailer")) || kinoVideos[0];
    if (kinoVideo?.youtube_video_id) {
      return getYouTubeEmbedUrl(kinoVideo.youtube_video_id);
    }
  }

  // 2. Fallback to TMDB trailers
  const videos = await fetchTMDBVideos(tmdbId, type);
  const bestVideo = getBestPlaybackVideo(videos);

  if (!bestVideo) return null;

  return getYouTubeEmbedUrl(bestVideo.key);
}

export default {
  fetchTMDBVideos,
  getBestPlaybackVideo,
  getYouTubeEmbedUrl,
  getYouTubeWatchUrl,
  extractTMDBId,
  extractTMDBType,
  getItemVideoUrl,
};