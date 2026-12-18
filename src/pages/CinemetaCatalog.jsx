import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import TitleCard from "../components/TitleCard";

export default function CinemetaCatalog() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // Simulated data fetch – in real app this would call Cinemeta's API via backend
  useEffect(() => {
    const mockData = [
      {
        id: "tt0111161",
        title: "The Shawshank Redemption",
        posterUrl: "https://picsum.photos/seed/1/300/450",
      },
      {
        id: "tt0110912",
        title: "The Godfather",
        posterUrl: "https://picsum.photos/seed/2/300/450",
      },
      {
        id: "tt0110969",
        title: "The Dark Knight",
        posterUrl: "https://picsum.photos/seed/3/300/450",
      },
      {
        id: "tt0068646",
        title: "12 Angry Men",
        posterUrl: "https://picsum.photos/seed/4/300/450",
      },
      {
        id: "tt0110357",
        title: "Schindler's List",
        posterUrl: "https://picsum.photos/seed/5/300/450",
      },
    ];

    // Simulate network delay
    const timer = setTimeout(() => {
      setItems(mockData);
      setLoading(false);
    }, 800);

    return () => clearTimeout(timer);
  }, []);

  if (loading) {
    return <div className="loading">Loading Cinemeta catalog...</div>;
  }

  const goBack = () => navigate(-1);

  return (
    <div className="page settings-page">
      <header className="page-head">
        <h1>Cinemeta Catalog</h1>
        <p>Sample catalog fetched from Cinemeta add‑on.</p>
        <button
          type="button"
          className="btn-secondary"
          onClick={goBack}
        >
          ← Back
        </button>
      </header>

      <section className="settings-card">
        <h2>Movies</h2>
        <div className="addon-list">
          {items.map((item) => (
            <div key={item.id} className="movie-card">
              <TitleCard item={item} />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}