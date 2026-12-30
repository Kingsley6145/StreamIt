import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import TitleCard from "../components/TitleCard";
import { addonProxyGet } from "../utils/addonProxy";

const CINEMETA_BASE = "https://cinemeta.codes";

export default function CinemetaCatalog() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const fetchCatalog = async () => {
    try {
      setLoading(true);
      setError(null);
      // Cinemeta exposes a "discovery" style catalog list endpoint
      const data = await addonProxyGet("catalog", {
        baseUrl: CINEMETA_BASE,
        type: "movie",
        id: "top",
      });
      const items = (data.metas || data.items || []).map((item) => ({
        id: item.id,
        title: item.name || item.title,
        posterUrl: item.poster,
        ...item,
      }));
      setItems(items);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCatalog();
  }, []);

  const goBack = () => navigate(-1);

  if (error) {
    return (
      <div className="page settings-page">
        <header className="page-head">
          <h1>Cinemeta Catalog</h1>
          <p>Unable to load catalog from Cinemeta add-on.</p>
        </header>
        <section className="settings-card">
          <p className="muted">{error}</p>
          <button type="button" className="btn-secondary" onClick={goBack}>
            ← Back
          </button>
        </section>
      </div>
    );
  }

  return (
    <div className="page settings-page">
      <header className="page-head">
        <h1>Cinemeta Catalog</h1>
        <p>Movies from the Cinemeta add-on.</p>
      </header>
      {!loading ? (
        <section className="settings-card">
          <h2>Movies</h2>
          <div className="addon-list">
            {items.map((item) => (
              <div key={item.id} className="movie-card">
                <TitleCard item={item} />
              </div>
            ))}
            {items.length === 0 && <p className="muted">No movies found.</p>}
          </div>
        </section>
      ) : (
        <div className="loading">Loading Cinemeta catalog…</div>
      )}
      <button type="button" className="btn-secondary" onClick={goBack}>
        ← Back
      </button>
    </div>
  );
}
