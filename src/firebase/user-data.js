import {
  get,
  ref,
  remove,
  update,
  serverTimestamp,
} from "firebase/database";
import { db } from "../firebase";

const USERS = "users";

export function userRef(uid) {
  return ref(db, `${USERS}/${uid}`);
}

export async function loadUserData(uid) {
  const snap = await get(userRef(uid));
  if (!snap.exists()) return { watchlist: [], playback: {}, addons: {} };
  const data = snap.val() || {};
  return {
    watchlist: Array.isArray(data.watchlist) ? data.watchlist : [],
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
    updatedAt: serverTimestamp(),
  });
}

export async function markWatched(uid, id, extra = {}) {
  await update(userRef(uid), {
    [`playback/${id}`]: {
      progress: 0.01,
      ...extra,
      updated: Date.now(),
    },
    updatedAt: serverTimestamp(),
  });
}

export async function clearPlayback(uid) {
  await update(userRef(uid), { playback: {}, updatedAt: serverTimestamp() });
}

export async function clearWatchlist(uid) {
  await update(userRef(uid), { watchlist: [], updatedAt: serverTimestamp() });
}

export async function setAddon(uid, addon) {
  await update(userRef(uid), {
    [`addons/${addon.id}`]: { ...addon, installedAt: serverTimestamp() },
    updatedAt: serverTimestamp(),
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
  await update(userRef(uid), { watchlist: next, updatedAt: serverTimestamp() });
  return next;
}
