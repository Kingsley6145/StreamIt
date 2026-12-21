import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useAppState } from "../context/AppState";
import { addonProxyGet } from "../utils/addonProxy";

const exampleAddons = [
  {
    id: "example-catalogue",
    name: "Public Domain Catalogue",
    type: "Catalogue",
    description: "Public-domain movies and series for discovery.",
    status: "available",
  },
  {
    id: "example-subtitles",
    name: "Community Subtitles",
    type: "Subtitles",
    description: "Community-submitted subtitle tracks.",
    status: "available",
  },
];

export default function Addons() {
  const { user, ready } = useAuth();
  const { addons, setAddon, removeAddon, loading } = useAppState();
  const navigate = useNavigate();

  const [tab, setTab] = useState("installed");
  const [installUrl, setInstallUrl] = useState("");
  const [fetchingManifest, setFetchingManifest] = useState(false);

  const installedAddons = Object.values(addons);

  if (!ready || loading) {
    return (
      <div className="page settings-page">
        <header className="page-head">
          <h1>Add-ons</h1>
          <p>Loading your add-ons…</p>
        </header>
      </div>
    );
  }

  return (
    <div className="page settings-page">
      <header className="page-head">
        <h1>Add-ons</h1>
        <p>
          Extend your entertainment experience. Install compatible add-ons to add catalogues,
          metadata, subtitles and playback sources.
        </p>
        <div className="filter-row">
          {["installed", "explore"].map((t) => (
            <button
              key={t}
              type="button"
              className={`filter-chip${tab === t ? " active" : ""}`}
              onClick={() => setTab(t)}
            >
              {t === "installed" ? "Installed" : "Explore"}
            </button>
          ))}
        </div>
      </header>

      {tab === "installed" && (
        <section className="settings-card">
          <h2>Installed add-ons</h2>
          {installedAddons.length === 0 ? (
            <p className="muted">
              No add-ons installed yet. Install one from Explore or add one by manifest URL below.
            </p>
          ) : (
            <div className="addon-list">
              {installedAddons.map((addon) => (
                <article key={addon.id} className="addon-card">
                  <div className="addon-info">
                    <h3>{addon.name}</h3>
                    <span className="addon-type">{addon.type}</span>
                    <p className="muted">{addon.description}</p>
                    <span className={`addon-status ${addon.status}`}>{addon.status}</span>
                  </div>
                  <div className="addon-actions">
                    <button type="button" className="btn-secondary">Manage</button>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => removeAddon(addon.id)}
                    >
                      Uninstall
                    </button>
                    {addon.id === "cinemeta" && (
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => navigate("/cinemeta")}
                      >
                        View Cinemeta Catalog
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === "explore" && (
        <section className="settings-card">
          <h2>Available add-ons</h2>
          {exampleAddons.length === 0 ? (
            <p className="muted">No add-ons available right now.</p>
          ) : (
            <div className="addon-list">
              {exampleAddons.map((addon) => (
                <article key={addon.id} className="addon-card">
                  <div className="addon-info">
                    <h3>{addon.name}</h3>
                    <span className="addon-type">{addon.type}</span>
                    <p className="muted">{addon.description}</p>
                    <span className={`addon-status ${addon.status}`}>{addon.status}</span>
                  </div>
                  <div className="addon-actions">
                    <button
                      type="button"
                      className="btn-secondary"
                      disabled={installedAddons.some((item) => item.id === addon.id)}
                      onClick={() => setAddon(addon)}
                    >
                      {installedAddons.some((item) => item.id === addon.id)
                        ? "Installed"
                        : "Install"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      <section className="settings-card">
        <h2>Install from URL</h2>
        <p className="muted">
          Add a compatible add-on using its manifest URL (for example:{" "}
          <code>https://example.com/manifest.json</code>).
        </p>
        <div className="filter-row" style={{ gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <input
            type="url"
            placeholder="https://example.com/manifest.json"
            value={installUrl}
            onChange={(event) => setInstallUrl(event.target.value)}
            style={{
              flex: 1,
              minWidth: 200,
              height: 44,
              borderRadius: 10,
              border: "1px solid rgba(255, 255, 255, 0.08)",
              background: "#161618",
              padding: "0 16px",
              color: "inherit",
            }}
          />
          <button
            type="button"
            disabled={!installUrl || fetchingManifest}
            className="btn-secondary"
            onClick={async () => {
              if (!installUrl) return;
              setFetchingManifest(true);
              try {
                const manifest = await addonProxyGet("manifest", { url: installUrl });
                const id = manifest.id || installUrl.replace(/[^a-z0-9-]/gi, "-").toLowerCase();
                setAddon({
                  id,
                  name: manifest.name || id,
                  type: manifest.type || "Catalogue",
                  description: manifest.description || "Add-on installed from manifest URL.",
                  manifestUrl: installUrl,
                  status: "active",
                  ...(manifest.id ? { resources: manifest.resources } : {}),
                });
                setInstallUrl("");
              } catch (err) {
                alert(`Failed to install add-on: ${err.message}`);
              } finally {
                setFetchingManifest(false);
              }
            }}
          >
            {fetchingManifest ? "Fetching…" : "Install"}
          </button>
        </div>
      </section>
    </div>
  );
}
