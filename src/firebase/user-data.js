import {
  deleteField,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../firebase";

const USERS = "users";

export function userDocRef(uid) {
  return doc(db, USERS, uid);
}

// Ensure the user document exists before any field-level updates.
// updateDoc / transaction.update both fail on a missing document.
export async function ensureUserDoc(uid) {
  const ref = userDocRef(uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, {
      uid,
      addons: {},
      watchlist: [],
      playback: {},
      updatedAt: serverTimestamp(),
    });
  }
}

export async function loadUserData(uid) {
  const snap = await getDoc(userDocRef(uid));
  if (!snap.exists()) return { watchlist: [], playback: {}, addons: {} };
  const data = snap.data() || {};
  return {
    watchlist: Array.isArray(data.watchlist) ? data.watchlist : [],
    playback: data.playback && typeof data.playback === "object" ? data.playback : {},
    addons: data.addons && typeof data.addons === "object" ? data.addons : {},
  };
}

export async function toggleWatchlist(uid, id) {
  return runTransaction(db, async (transaction) => {
    const ref = userDocRef(uid);
    const snap = await transaction.get(ref);
    if (!snap.exists()) {
      transaction.set(ref, {
        uid,
        addons: {},
        watchlist: [],
        playback: {},
        updatedAt: serverTimestamp(),
      });
    }
    const watchlist = Array.isArray(snap.data()?.watchlist) ? [...snap.data().watchlist] : [];
    const next = watchlist.includes(id)
      ? watchlist.filter((item) => item !== id)
      : [...watchlist, id];
    transaction.update(ref, { watchlist: next, updatedAt: serverTimestamp() });
    return next;
  });
}

export async function setProgress(uid, id, progress, extra = {}) {
  await ensureUserDoc(uid);
  const next = Math.min(0.99, Math.max(0, progress));
  await updateDoc(userDocRef(uid), {
    [`playback.${id}`]: {
      ...extra,
      progress: next,
      updated: serverTimestamp(),
    },
    updatedAt: serverTimestamp(),
  });
}

export async function markWatched(uid, id, extra = {}) {
  await ensureUserDoc(uid);
  await updateDoc(userDocRef(uid), {
    [`playback.${id}`]: {
      progress: 0.01,
      ...extra,
      updated: serverTimestamp(),
    },
    updatedAt: serverTimestamp(),
  });
}

export async function clearPlayback(uid) {
  await ensureUserDoc(uid);
  await updateDoc(userDocRef(uid), { playback: {}, updatedAt: serverTimestamp() });
}

export async function clearWatchlist(uid) {
  await ensureUserDoc(uid);
  await updateDoc(userDocRef(uid), { watchlist: [], updatedAt: serverTimestamp() });
}

export async function setAddon(uid, addon) {
  await ensureUserDoc(uid);
  await updateDoc(userDocRef(uid), {
    [`addons.${addon.id}`]: { ...addon, installedAt: serverTimestamp() },
    updatedAt: serverTimestamp(),
  });
}

export async function removeAddon(uid, addonId) {
  await ensureUserDoc(uid);
  await updateDoc(userDocRef(uid), {
    [`addons.${addonId}`]: deleteField(),
    updatedAt: serverTimestamp(),
  });
}
