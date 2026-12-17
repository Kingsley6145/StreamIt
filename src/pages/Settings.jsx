import { useEffect } from "react";
import { useAppState } from "../context/AppState";

const qualities = ["Auto", "720p", "1080p", "4K"];

export default function Settings() {
  const {
    profileName,
    setProfileName,
    autoplay,
    setAutoplay,
    quality,
    setQuality,
    clearPlayback,
    clearWatchlist,
    continueWatching,
    myList,
  } = useAppState();

  useEffect(() => {
    document.title = "Settings · StreamIt";
  }, []);

  return (
    <div className="page settings-page">
      <header className="page-head">
        <h1>Settings</h1>
        <p>Profile and playback preferences stay on this device.</p>
      </header>

      <section className="settings-card">
        <h2>Profile</h2>
        <label className="field">
          <span>Display name</span>
          <input
            value={profileName}
            maxLength={18}
            onChange={(event) => setProfileName(event.target.value)}
          />
        </label>
        <div className="profile-preview">
          <img src="/avatar.svg" alt="" />
          <div>
            <strong>{profileName.trim() || "Guest"}</strong>
            <span>Shown in the sidebar</span>
          </div>
        </div>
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
