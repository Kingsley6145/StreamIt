import { get, ref, remove, update } from "firebase/database";
import { db } from "../firebase";

const USERS = "users";

export function userRef(uid) {
  return ref(db, `${USERS}/${uid}`);
}

export async function loadUserData(uid) {
  const snap = await get(userRef(uid));
  if (!snap.exists()) return { watchlist: [], playback: {}, addons: {} };
  const data = snap.val() || {};
  const rawWatchlist = data.watchlist;
  const watchlist = Array.isArray(rawWatchlist)
    ? rawWatchlist
    : rawWatchlist && typeof rawWatchlist === "object"
      ? Object.values(rawWatchlist).filter((item) => typeof item === "string")
      : [];
  return {
    watchlist,
    playback: data.playback && typeof data.playback === "object" ? data.playback : {},
    addons: data.addons && typeof data.addons === "object" ? data.addons : {},
  };
}

export async function setProgress(uid, id, progress, extra = {}) {
  const next = Math.min(0.99, Math.max(0, progress));
  await update(userRef(uid), {
    [`playback/${id}`]: {
      ...extra,
      progress: next,
      updated: Date.now(),
    },
    updatedAt: Date.now(),
  });
}

export async function markWatched(uid, id, extra = {}) {
  await update(userRef(uid), {
    [`playback/${id}`]: {
      progress: 0.01,
      ...extra,
      updated: Date.now(),
    },
    updatedAt: Date.now(),
  });
}

export async function clearPlayback(uid) {
  await update(userRef(uid), { playback: {}, updatedAt: Date.now() });
}

export async function clearWatchlist(uid) {
  await update(userRef(uid), { watchlist: [], updatedAt: Date.now() });
}

export async function setAddon(uid, addon) {
  await update(userRef(uid), {
    [`addons/${addon.id}`]: { ...addon, installedAt: Date.now() },
    updatedAt: Date.now(),
  });
}

export async function removeAddon(uid, addonId) {
  await remove(ref(db, `${USERS}/${uid}/addons/${addonId}`));
}

export async function toggleWatchlist(uid, id) {
  const current = await loadUserData(uid);
  const watchlist = Array.isArray(current.watchlist) ? [...current.watchlist] : [];
  const next = watchlist.includes(id)
    ? watchlist.filter((item) => item !== id)
    : [...watchlist, id];
  await update(userRef(uid), { watchlist: next, updatedAt: Date.now() });
  return next;
}
