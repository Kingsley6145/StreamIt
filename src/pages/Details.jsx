import { useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import BadgeRow, { MetaLine } from "../components/BadgeRow";
import MediaRow from "../components/MediaRow";
import { useAuth } from "../context/AuthContext";
import { useAppState } from "../context/AppState";
import { backdropFor } from "../data/catalog";

export default function Details() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { getTitle, titles, watchlist, toggleWatchlist, playback } = useAppState();
  const item = getTitle(id);

  useEffect(() => {
    document.title = item ? `${item.title} · StreamIt` : "Not found · StreamIt";
    window.scrollTo(0, 0);
  }, [item]);

  if (!item) {
    return (
      <div className="page">
        <div className="empty-panel">
          <h2>That title is not in the catalog</h2>
          <Link className="btn-primary" to="/">
            Back home
          </Link>
        </div>
      </div>
    );
  }

  const saved = watchlist.includes(item.id);
  const progress = playback[item.id]?.progress ?? 0;
  const canResume = progress > 0.02 && progress < 0.97;
  const related = titles.filter(
    (candidate) => candidate.id !== item.id && (candidate.type === item.type || candidate.genres.some((genre) => item.genres.includes(genre))),
  );

  return (
    <div className="details">
      <section className="details-hero" style={{ "--tint": item.tint, "--pos": item.focus }}>
        {backdropFor(item) && (
          <img
            src={backdropFor(item)}
            alt=""
            onError={(event) => {
              event.currentTarget.style.opacity = "0";
            }}
          />
        )}
        <div className="hero-tint" />
        <div className="hero-scrim" />
        <div className="hero-copy details-copy">
          <h1 className="hero-title">{item.title}</h1>
          <MetaLine item={item} />
          <BadgeRow item={item} />
          <p className="hero-overview">{item.overview}</p>
          <div className="details-actions">
            <button type="button" className="btn-primary" onClick={() => navigate(`/watch/${item.id}`)}>
              {user && canResume ? "Resume" : "Play"}
            </button>
            {user && (
              <button type="button" className={`btn-secondary${saved ? " saved" : ""}`} onClick={() => toggleWatchlist(item.id)}>
                {saved ? "In My List" : "Add to My List"}
              </button>
            )}
          </div>
        </div>
      </section>

      {item.episodes?.length > 0 && (
        <section className="episode-block">
          <h2>Episodes</h2>
          <ol className="episode-list">
            {item.episodes.map((episode) => (
              <li key={`${episode.season}-${episode.episode}`}>
                <button
                  type="button"
                  onClick={() => navigate(`/watch/${item.id}?s=${episode.season}&e=${episode.episode}`)}
                >
                  <span className="ep-index">
                    {episode.season}×{episode.episode}
                  </span>
                  <span className="ep-copy">
                    <strong>{episode.title}</strong>
                    <span>{episode.overview}</span>
                  </span>
                  <span className="ep-runtime">{episode.runtime}</span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      )}

      <MediaRow title="More Like This" suffix={item.type} items={related.slice(0, 12)} />
    </div>
  );
}
