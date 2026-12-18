import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { signOut, updateProfile } from "firebase/auth";
import { auth } from "../firebase";
import AccountMark from "../components/AccountMark";
import { accountName, useAuth } from "../context/AuthContext";
import { useAppState } from "../context/AppState";

const qualities = ["Auto", "720p", "1080p", "4K"];

export default function Settings() {
  const { user, refreshUser } = useAuth();
  const {
    autoplay,
    setAutoplay,
    quality,
    setQuality,
    clearPlayback,
    clearWatchlist,
    continueWatching,
    myList,
  } = useAppState();
  const [draftName, setDraftName] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState("");

  useEffect(() => {
    document.title = "Settings · StreamIt";
  }, []);

  useEffect(() => {
    setDraftName(user?.displayName || "");
  }, [user]);

  async function saveName(event) {
    event.preventDefault();
    const next = draftName.trim();
    if (!next || !auth.currentUser) return;
    setSavingName(true);
    setNameError("");
    try {
      await updateProfile(auth.currentUser, { displayName: next });
      refreshUser();
    } catch {
      setNameError("Couldn’t save that name. Try again.");
    } finally {
      setSavingName(false);
    }
  }

  return (
    <div className="page settings-page">
      <header className="page-head">
        <h1>Settings</h1>
        <p>Your name shows after you sign in. Playback preferences stay on this device.</p>
      </header>

      <section className="settings-card">
        <h2>Account</h2>
        {user ? (
          <>
            <form onSubmit={saveName}>
              <label className="field">
                <span>Display name</span>
                <input
                  value={draftName}
                  maxLength={24}
                  onChange={(event) => setDraftName(event.target.value)}
                />
              </label>
              <div className="profile-preview">
                <AccountMark user={user} />
                <div>
                  <strong>{accountName(user)}</strong>
                  <span>{user.email}</span>
                </div>
              </div>
              {nameError && <p className="auth-error">{nameError}</p>}
              <div className="details-actions">
                <button type="submit" className="btn-primary" disabled={savingName || !draftName.trim()}>
                  {savingName ? "Saving…" : "Save name"}
                </button>
                <button type="button" className="btn-secondary" onClick={() => signOut(auth)}>
                  Sign out
                </button>
              </div>
            </form>
          </>
        ) : (
          <>
            <p>Sign in when you want your name on StreamIt. Movies stay open either way.</p>
            <div className="details-actions">
              <Link to="/login" className="btn-primary">Sign in</Link>
              <Link to="/signup" className="btn-secondary">Create account</Link>
            </div>
          </>
        )}
      </section>

      <section className="settings-card">
        <h2>Playback</h2>
        <label className="toggle-row">
          <span>
            <strong>Autoplay next title</strong>
            <small>When a preview ends, open the next title in the catalog.</small>
          </span>
          <input type="checkbox" checked={autoplay} onChange={(event) => setAutoplay(event.target.checked)} />
        </label>
        <div className="field">
          <span>Quality label</span>
          <div className="filter-row">
            {qualities.map((option) => (
              <button
                key={option}
                type="button"
                className={`filter-chip${quality === option ? " active" : ""}`}
                onClick={() => setQuality(option)}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
      </section>

      {user && (
        <section className="settings-card">
          <h2>Library data</h2>
          <p className="muted">
            {continueWatching.length} in progress · {myList.length} saved
          </p>
          <div className="details-actions">
            <button type="button" className="btn-secondary" onClick={clearPlayback}>
              Clear continue watching
            </button>
            <button type="button" className="btn-secondary" onClick={clearWatchlist}>
              Clear my list
            </button>
          </div>
        </section>
      )}

      <section className="settings-card">
        <h2>About StreamIt</h2>
        <p>
          StreamIt is the website shell for a movie and series app. This version is the interface:
          home, search, library, details, and a player. Playback uses a short preview film so the
          controls work before a real source is connected.
        </p>
      </section>
    </div>
  );
}
