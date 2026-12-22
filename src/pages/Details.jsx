import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import BadgeRow, { MetaLine } from "../components/BadgeRow";
import MediaRow from "../components/MediaRow";
import { useAuth } from "../context/AuthContext";
import { useAppState } from "../context/AppState";
import { backdropFor, getMovieDetails, getTvDetails, getAllSeasonEpisodes } from "../data/catalog";

export default function Details() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { getTitle, titles, watchlist, toggleWatchlist, playback, catalogLoading } = useAppState();
  const item = getTitle(id);

  useEffect(() => {
    document.title = item ? `${item.title} · StreamIt` : catalogLoading ? "StreamIt" : "Not found · StreamIt";
    window.scrollTo(0, 0);
  }, [item, catalogLoading]);

  if (catalogLoading) {
    return (
      <div className="page">
        <div className="empty-panel">
          <h2>Loading catalog…</h2>
          <p>Please wait while titles load, then click View Details again.</p>
        </div>
      </div>
    );
  }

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

  const [details, setDetails] = useState(null);
  const [seasonEpisodes, setSeasonEpisodes] = useState(null);
  const [expandedSeason, setExpandedSeason] = useState(null);

  useEffect(() => {
    ;(async () => {
      const d = item.type === "Movie" ? await getMovieDetails(item.id) : await getTvDetails(item.id);
      setDetails(d);
      if (item.type === "Series" && d) {
        const se = await getAllSeasonEpisodes(item.id);
        setSeasonEpisodes(se);
      }
    })();
  }, [item]);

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

          {/* Director / Writer / Cast */}
          {details && (
            <div className="details-meta">
              {details.director && (
                <div className="meta-row">
                  <span className="meta-label">Director</span>
                  <span className="meta-value">{details.director.name}</span>
                </div>
              )}
              {details.writer && (
                <div className="meta-row">
                  <span className="meta-label">Writer</span>
                  <span className="meta-value">{details.writer.name}</span>
                </div>
              )}
              {details.cast && details.cast.length > 0 && (
                <div className="meta-row">
                  <span className="meta-label">Cast</span>
                  <span className="meta-value">
                    {details.cast.map((c) => c.name).join(", ")}
                  </span>
                </div>
              )}
            </div>
          )}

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

      {/* TV Season Episodes Expandable Section */}
      {item.type === "Series" && details && seasonEpisodes && (
        <section className="episode-block">
          <h2>Episodes</h2>
          {Object.entries(seasonEpisodes).map(([seasonNum, episodes]) => (
            <div key={`season-${seasonNum}`} className="season-expander">
              <div
                className="season-header"
                onClick={() => setExpandedSeason(seasonNum === expandedSeason ? null : seasonNum)}
              >
                Season {seasonNum}: {episodes.length} episodes
              </div>
              {expandedSeason === seasonNum && (
                <ol className="episode-list">
                  {episodes.map((episode) => (
                    <li key={`${episode.season}-${episode.episode}`}>
                      <button
                        type="button"
                        onClick={() => navigate(`/watch/${item.id}?s=${episode.season}&e=${episode.episode}`)}
                      >
                        <span className="ep-index">
                          S{episode.season}E{episode.episode}
                        </span>
                        <span className="ep-copy">
                          <strong>{episode.title}</strong>
                          <span>{episode.airDate || ""}</span>
                        </span>
                        <span className="ep-runtime">{episode.runtime}</span>
                      </button>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          ))}
        </section>
      )}

      <MediaRow title="More Like This" suffix={item.type} items={related.slice(0, 12)} />
    </div>
  );
}
