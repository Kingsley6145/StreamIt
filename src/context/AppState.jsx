import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { getTitle, titles } from "../data/catalog";
import { useAuth } from "./AuthContext";

const DEVICE_KEY = "streamit-state-v1";

const deviceSeed = {
  profileName: "",
  autoplay: true,
  quality: "1080p",
};

const emptyPersonal = {
  watchlist: [],
  playback: {},
};

function personalKey(uid) {
  return `streamit-personal-v1:${uid}`;
}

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

function readPersonal(raw) {
  const parsed = JSON.parse(raw);
  return {
    watchlist: Array.isArray(parsed.watchlist) ? parsed.watchlist : [],
    playback: parsed.playback && typeof parsed.playback === "object" ? parsed.playback : {},
  };
}

function claimLegacyPersonal() {
  try {
    const raw = localStorage.getItem(DEVICE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const watchlist = Array.isArray(parsed.watchlist) ? parsed.watchlist : [];
    const playback = parsed.playback && typeof parsed.playback === "object" ? parsed.playback : {};
    if (watchlist.length === 0 && Object.keys(playback).length === 0) return null;
    const device = loadDevice();
    localStorage.setItem(DEVICE_KEY, JSON.stringify(device));
    return { watchlist, playback };
  } catch {
    return null;
  }
}

function loadPersonal(uid) {
  try {
    const saved = localStorage.getItem(personalKey(uid));
    if (saved) return readPersonal(saved);
  } catch {
    return emptyPersonal;
  }
  const legacy = claimLegacyPersonal();
  if (!legacy) return emptyPersonal;
  localStorage.setItem(personalKey(uid), JSON.stringify(legacy));
  return legacy;
}

const AppStateContext = createContext(null);

export function AppStateProvider({ children }) {
  const { user, ready } = useAuth();
  const uid = user?.uid || null;
  const uidRef = useRef(null);
  const [device, setDevice] = useState(loadDevice);
  const [personal, setPersonal] = useState(emptyPersonal);

  const writePersonal = useCallback((updater) => {
    setPersonal((current) => {
      const next = typeof updater === "function" ? updater(current) : updater;
      if (uidRef.current) {
        localStorage.setItem(personalKey(uidRef.current), JSON.stringify(next));
      }
      return next;
    });
  }, []);

  useEffect(() => {
    if (!ready) return;
    uidRef.current = uid;
    setPersonal(uid ? loadPersonal(uid) : emptyPersonal);
  }, [uid, ready]);

  useEffect(() => {
    localStorage.setItem(DEVICE_KEY, JSON.stringify(device));
  }, [device]);

  const toggleWatchlist = useCallback((id) => {
    if (!uidRef.current) return;
    writePersonal((current) => ({
      ...current,
      watchlist: current.watchlist.includes(id)
        ? current.watchlist.filter((item) => item !== id)
        : [...current.watchlist, id],
    }));
  }, [writePersonal]);

  const setProgress = useCallback((id, progress) => {
    if (!uidRef.current) return;
    const next = Math.min(0.99, Math.max(0, progress));
    writePersonal((current) => ({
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
  }, [writePersonal]);

  const markWatched = useCallback((id, extra = {}) => {
    if (!uidRef.current) return;
    writePersonal((current) => ({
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
  }, [writePersonal]);

  const setProfileName = useCallback((profileName) => {
    setDevice((current) => ({ ...current, profileName }));
  }, []);

  const setAutoplay = useCallback((autoplay) => {
    setDevice((current) => ({ ...current, autoplay }));
  }, []);

  const setQuality = useCallback((quality) => {
    setDevice((current) => ({ ...current, quality }));
  }, []);

  const clearPlayback = useCallback(() => {
    if (!uidRef.current) return;
    writePersonal((current) => ({ ...current, playback: {} }));
  }, [writePersonal]);

  const clearWatchlist = useCallback(() => {
    if (!uidRef.current) return;
    writePersonal((current) => ({ ...current, watchlist: [] }));
  }, [writePersonal]);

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
    device,
    personal,
    uid,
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
