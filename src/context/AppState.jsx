import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getTitle, titles } from "../data/catalog";

const STORAGE_KEY = "streamit-state-v1";

const seed = {
  profileName: "klngs",
  autoplay: true,
  quality: "1080p",
  watchlist: ["permafrost", "clayface"],
  playback: {
    whalefall: { progress: 5 / 110, updated: 4 },
    "street-fighter": { progress: 95 / 110, updated: 3 },
    "bourne-legacy": { progress: 10 / 126, updated: 2 },
    "the-gentlemen": {
      progress: 26 / 92,
      updated: 1,
      season: 1,
      episode: 1,
      episodeTitle: "Refined Aggression",
    },
  },
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seed;
    const parsed = JSON.parse(raw);
    return {
      ...seed,
      ...parsed,
      watchlist: Array.isArray(parsed.watchlist) ? parsed.watchlist : seed.watchlist,
      playback: parsed.playback && typeof parsed.playback === "object" ? parsed.playback : seed.playback,
    };
  } catch {
    return seed;
  }
}

const AppStateContext = createContext(null);

export function AppStateProvider({ children }) {
  const [state, setState] = useState(loadState);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const toggleWatchlist = useCallback((id) => {
    setState((current) => ({
      ...current,
      watchlist: current.watchlist.includes(id)
        ? current.watchlist.filter((item) => item !== id)
        : [...current.watchlist, id],
    }));
  }, []);

  const setProgress = useCallback((id, progress) => {
    const next = Math.min(0.99, Math.max(0, progress));
    setState((current) => ({
      ...current,
      playback: {
        ...current.playback,
        [id]: {
          ...current.playback[id],
          progress: next,
          updated: current.playback[id]?.updated ?? Date.now(),
        },
      },
    }));
  }, []);

  const markWatched = useCallback((id, extra = {}) => {
    setState((current) => ({
      ...current,
      playback: {
        ...current.playback,
        [id]: {
          progress: 0.01,
          ...current.playback[id],
          ...extra,
          updated: Date.now(),
        },
      },
    }));
  }, []);

  const setProfileName = useCallback((profileName) => {
    setState((current) => ({ ...current, profileName }));
  }, []);

  const setAutoplay = useCallback((autoplay) => {
    setState((current) => ({ ...current, autoplay }));
  }, []);

  const setQuality = useCallback((quality) => {
    setState((current) => ({ ...current, quality }));
  }, []);

  const clearPlayback = useCallback(() => {
    setState((current) => ({ ...current, playback: {} }));
  }, []);

  const clearWatchlist = useCallback(() => {
    setState((current) => ({ ...current, watchlist: [] }));
  }, []);

  const value = useMemo(() => {
    const continueWatching = Object.entries(state.playback)
      .filter(([, entry]) => entry.progress > 0.005 && entry.progress < 0.97)
      .sort((a, b) => b[1].updated - a[1].updated)
      .map(([id, entry]) => {
        const title = getTitle(id);
        return title ? { ...title, playback: entry } : null;
      })
      .filter(Boolean);

    const myList = state.watchlist.map((id) => getTitle(id)).filter(Boolean);

    return {
      ...state,
      titles,
      continueWatching,
      myList,
      getTitle,
      toggleWatchlist,
      setProgress,
      markWatched,
      setProfileName,
      setAutoplay,
      setQuality,
      clearPlayback,
      clearWatchlist,
    };
  }, [
    state,
    toggleWatchlist,
    setProgress,
    markWatched,
    setProfileName,
    setAutoplay,
    setQuality,
    clearPlayback,
    clearWatchlist,
  ]);

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const context = useContext(AppStateContext);
  if (!context) {
    throw new Error("useAppState must be used within AppStateProvider");
  }
  return context;
}
