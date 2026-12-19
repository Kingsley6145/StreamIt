import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { getTitle, titles } from "../data/catalog";
import { useAuth } from "./AuthContext";
import {
  loadUserData,
  toggleWatchlist as fbToggleWatchlist,
  setProgress as fbSetProgress,
  markWatched as fbMarkWatched,
  clearPlayback as fbClearPlayback,
  clearWatchlist as fbClearWatchlist,
  setAddon as fbSetAddon,
  removeAddon as fbRemoveAddon,
} from "../firebase/user-data";

const DEVICE_KEY = "streamit-state-v1";

const deviceSeed = {
  profileName: "",
  autoplay: true,
  quality: "1080p",
};

const emptyPersonal = {
  watchlist: [],
  playback: {},
  addons: {},
};

function loadDevice() {
  try {
    const raw = localStorage.getItem(DEVICE_KEY);
    if (!raw) return deviceSeed;
    const parsed = JSON.parse(raw);
    return {
      ...deviceSeed,
      profileName: typeof parsed.profileName === "string" ? parsed.profileName : "",
      autoplay: typeof parsed.autoplay === "boolean" ? parsed.autoplay : deviceSeed.autoplay,
      quality: typeof parsed.quality === "string" ? parsed.quality : deviceSeed.quality,
    };
  } catch {
    return deviceSeed;
  }
}

const AppStateContext = createContext(null);

export function AppStateProvider({ children }) {
  const { user, ready } = useAuth();
  const uid = user?.uid || null;
  const uidRef = useRef(null);
  const [device, setDevice] = useState(loadDevice);
  const [personal, setPersonal] = useState(emptyPersonal);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!ready) return;
    uidRef.current = uid;
    if (uid) {
      loadPersonal(uid);
    } else {
      setPersonal(emptyPersonal);
      setLoading(false);
    }
  }, [uid, ready]);

  async function loadPersonal(uid) {
    setLoading(true);
    try {
      const data = await loadUserData(uid);
      setPersonal(data);
    } catch {
      setPersonal(emptyPersonal);
    } finally {
      setLoading(false);
    }
  }

  // Persist device prefs to localStorage (device-only settings)
  useEffect(() => {
    localStorage.setItem(DEVICE_KEY, JSON.stringify(device));
  }, [device]);

  // ---- watchlist ----
  const toggleWatchlist = useCallback(async (id) => {
    const current = personal.watchlist;
    const next = current.includes(id)
      ? current.filter((item) => item !== id)
      : [...current, id];
    setPersonal((cur) => ({ ...cur, watchlist: next }));
    if (uidRef.current) {
      try {
        await fbToggleWatchlist(uidRef.current, id);
      } catch {
        setPersonal((cur) => ({ ...cur, watchlist: current }));
      }
    }
  }, [personal.watchlist]);

  // ---- playback ----
  const setProgress = useCallback(async (id, progress) => {
    const current = personal.playback[id];
    const next = Math.min(0.99, Math.max(0, progress));
    setPersonal((cur) => ({
      ...cur,
      playback: {
        ...cur.playback,
        [id]: {
          ...cur.playback[id],
          progress: next,
          updated: Date.now(),
        },
      },
    }));
    if (uidRef.current) {
      try {
        await fbSetProgress(uidRef.current, id, next);
      } catch {
        setPersonal((cur) => ({ ...cur, playback: { ...cur.playback, [id]: current } }));
      }
    }
  }, [personal.playback]);

  const markWatched = useCallback(async (id, extra = {}) => {
    const current = personal.playback[id];
    setPersonal((cur) => ({
      ...cur,
      playback: {
        ...cur.playback,
        [id]: {
          progress: 0.01,
          ...cur.playback[id],
          ...extra,
          updated: Date.now(),
        },
      },
    }));
    if (uidRef.current) {
      try {
        await fbMarkWatched(uidRef.current, id, extra);
      } catch {
        setPersonal((cur) => ({ ...cur, playback: { ...cur.playback, [id]: current } }));
      }
    }
  }, [personal.playback]);

  // ---- profile / device settings ----
  const setProfileName = useCallback((profileName) => {
    setDevice((current) => ({ ...current, profileName }));
  }, []);

  const setAutoplay = useCallback((autoplay) => {
    setDevice((current) => ({ ...current, autoplay }));
  }, []);

  const setQuality = useCallback((quality) => {
    setDevice((current) => ({ ...current, quality }));
  }, []);

  // ---- addons ----
  const setAddon = useCallback(async (addon) => {
    const current = personal.addons;
    setPersonal((cur) => ({
      ...cur,
      addons: { ...cur.addons, [addon.id]: { ...addon } },
    }));
    if (uidRef.current) {
      try {
        await fbSetAddon(uidRef.current, addon);
      } catch {
        setPersonal((cur) => ({ ...cur, addons: current }));
      }
    }
  }, [personal.addons]);

  const removeAddon = useCallback(async (addonId) => {
    const current = personal.addons;
    setPersonal((cur) => {
      const next = { ...cur.addons };
      delete next[addonId];
      return { ...cur, addons: next };
    });
    if (uidRef.current) {
      try {
        await fbRemoveAddon(uidRef.current, addonId);
      } catch {
        setPersonal((cur) => ({ ...cur, addons: current }));
      }
    }
  }, [personal.addons]);

  const clearPlayback = useCallback(async () => {
    setPersonal((cur) => ({ ...cur, playback: {} }));
    if (uidRef.current) {
      try {
        await fbClearPlayback(uidRef.current);
      } catch {
        setPersonal((cur) => ({ ...cur, playback: personal.playback }));
      }
    }
  }, [personal.playback]);

  const clearWatchlist = useCallback(async () => {
    setPersonal((cur) => ({ ...cur, watchlist: [] }));
    if (uidRef.current) {
      try {
        await fbClearWatchlist(uidRef.current);
      } catch {
        setPersonal((cur) => ({ ...cur, watchlist: personal.watchlist }));
      }
    }
  }, [personal.watchlist]);

  const value = useMemo(() => {
    const signedIn = Boolean(uid);
    const continueWatching = signedIn
      ? Object.entries(personal.playback)
          .filter(([, entry]) => entry.progress > 0.005 && entry.progress < 0.97)
          .sort((a, b) => b[1].updated - a[1].updated)
          .map(([id, entry]) => {
            const title = getTitle(id);
            return title ? { ...title, playback: entry } : null;
          })
          .filter(Boolean)
      : [];

    const myList = signedIn ? personal.watchlist.map((id) => getTitle(id)).filter(Boolean) : [];

    return {
      ...device,
      watchlist: signedIn ? personal.watchlist : [],
      playback: signedIn ? personal.playback : {},
      addons: signedIn ? personal.addons : {},
      loading,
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
      setAddon,
      removeAddon,
      clearPlayback,
      clearWatchlist,
    };
  }, [
    device,
    personal,
    uid,
    loading,
    toggleWatchlist,
    setProgress,
    markWatched,
    setProfileName,
    setAutoplay,
    setQuality,
    setAddon,
    removeAddon,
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
