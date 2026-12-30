import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import MediaRow from "../components/MediaRow";
import { IconExpand, IconPlay } from "../components/Icons";
import { useAuth } from "../context/AuthContext";
import { useAppState } from "../context/AppState";
import { backdropFor, getMovieDetails, getTvDetails, getAllSeasonEpisodes } from "../data/catalog";
import { getTrailerForItem } from "../utils/tmdbVideo";

const COUNTRY_NAMES = {
  US: "United States of America",
  GB: "United Kingdom",
  CA: "Canada",
  AU: "Australia",
  DE: "Germany",
  FR: "France",
  IT: "Italy",
  ES: "Spain",
  JP: "Japan",
  KR: "South Korea",
  IN: "India",
  BR: "Brazil",
  MX: "Mexico",
  NL: "Netherlands",
  SE: "Sweden",
  NO: "Norway",
  DK: "Denmark",
  FI: "Finland",
  CH: "Switzerland",
  AT: "Austria",
  BE: "Belgium",
  PT: "Portugal",
  IE: "Ireland",
  NZ: "New Zealand",
  ZA: "South Africa",
  SG: "Singapore",
  CN: "China",
  TW: "Taiwan",
  HK: "Hong Kong",
  IL: "Israel",
  AE: "United Arab Emirates",
  SA: "Saudi Arabia",
  TR: "Turkey",
  RU: "Russia",
  AR: "Argentina",
  CL: "Chile",
  CO: "Colombia",
  PE: "Peru",
  ID: "Indonesia",
  TH: "Thailand",
  PH: "Philippines",
  MY: "Malaysia",
  VN: "Vietnam",
  EG: "Egypt",
  NG: "Nigeria",
  KE: "Kenya",
  GH: "Ghana",
};

function countryNames(codes) {
  return codes.map((code) => COUNTRY_NAMES[code] || code).filter(Boolean);
}

const LANGUAGE_NAMES = {
  en: "English", es: "Spanish", fr: "French", de: "German", it: "Italian",
  ja: "Japanese", ko: "Korean", zh: "Chinese", pt: "Portuguese", ru: "Russian",
  ar: "Arabic", hi: "Hindi", tr: "Turkish", nl: "Dutch", sv: "Swedish",
  no: "Norwegian", da: "Danish", fi: "Finnish", pl: "Polish", id: "Indonesian",
  th: "Thai", vi: "Vietnamese", ms: "Malay", tl: "Filipino", he: "Hebrew",
  el: "Greek", cs: "Czech", hu: "Hungarian", ro: "Romanian", uk: "Ukrainian",
};

function languageName(code) {
  return LANGUAGE_NAMES[code] || code.toUpperCase();
}

export default function Details() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { getTitle, titles, watchlist, toggleWatchlist, playback, catalogLoading } = useAppState();
  const item = getTitle(id);

  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    const onScroll = () => setScrollY(window.pageYOffset || document.documentElement.scrollTop);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const [details, setDetails] = useState(null);
  const [seasonEpisodes, setSeasonEpisodes] = useState(null);
  const [trailer, setTrailer] = useState(null);
  const [trailerLoading, setTrailerLoading] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [expandedSeason, setExpandedSeason] = useState(null);

  useEffect(() => {
    document.title = item ? `${item.title} · StreamIt` : catalogLoading ? "StreamIt" : "Not found · StreamIt";
    window.scrollTo(0, 0);
  }, [item, catalogLoading]);

  useEffect(() => {
    ;(async () => {
      if (!item) return;
      const d = item.type === "Movie" ? await getMovieDetails(item.id) : await getTvDetails(item.id);
      setDetails(d);
      if (item.type === "Series" && d) {
        const se = await getAllSeasonEpisodes(item.id);
        setSeasonEpisodes(se);
      }
    })();
  }, [item]);

  useEffect(() => {
    if (!item) return undefined;
    setTrailer(null);
    setTrailerLoading(true);
    let cancelled = false;
    getTrailerForItem(item.id)
      .then((url) => {
        if (!cancelled) setTrailer(url);
      })
      .catch(() => {
        if (!cancelled) setTrailer(null);
      })
      .finally(() => {
        if (!cancelled) setTrailerLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [item]);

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
  const canResume = progress > 0.005 && progress < 0.97;
  const related = titles.filter(
    (candidate) => candidate.id !== item.id && (candidate.type === item.type || candidate.genres.some((genre) => item.genres.includes(genre))),
  );

  const originalTitle = details?.original_title ?? details?.original_name ?? null;
  const originalLanguage = details?.original_language ?? null;

  return (
    <div className="details">
      <section className="details-hero" style={{ "--tint": item.tint, "--pos": item.focus }}>
        {backdropFor(item) && (
          <img
            src={backdropFor(item)}
            alt=""
            className="hero-bg"
            onError={(event) => {
              event.currentTarget.style.opacity = "0";
            }}
          />
        )}
        <div
          className="hero-overlay"
          style={{ opacity: Math.min(1, scrollY / 700) }}
        />
        <div className="hero-tint" />
        <div className="hero-scrim" />
      </section>

      <div className="details-content">
        <div className="hero-copy details-copy">
          <h1 className="hero-title">{item.title}</h1>
                    <p className="details-genre-mobile">
            {details?.genres?.map((g) => g.name).join(", ")}
          </p>
          <p className="details-genre-desktop">
            {details?.genres?.map((g) => g.name).join(", ")}
          </p>
          <p className="details-meta-desktop">
            <span>{details?.release_date || details?.first_air_date || ""}</span>
            {Number.isFinite(Number(item.rating)) && (
              <span className="imdb-lockup"><span className="imdb-mark">IMDb</span><span>{Number(item.rating).toFixed(1)}</span></span>
            )}
            {details?.origin_country && countryNames(details.origin_country).join(", ")}
            <span className="details-runtime-desktop">{item.runtime}</span>
          </p>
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

          <p className="details-rating-mobile">
            {details?.release_date || details?.first_air_date || item.year}
            {Number.isFinite(Number(item.rating)) && (
              <span className="imdb-lockup"><span className="imdb-mark">IMDb</span><span>{Number(item.rating).toFixed(1)}</span></span>
            )}
            {details?.origin_country && countryNames(details.origin_country).join(", ")}
          </p>
        </div>

        {/* Cast Section */}
        {details && (
          <div className="details-cast">
            <h3 className="details-cast-title">Cast</h3>
            <div className="cast-scroll">
              {(details.cast || []).map((c) => (
                <div key={c.id} className="cast-card">
                  {c.profile_path ? (
                    <img
                      src={`https://image.tmdb.org/t/p/w185${c.profile_path}`}
                      alt={c.name}
                      onError={(e) => { e.currentTarget.style.opacity = "0.3"; }}
                    />
                  ) : (
                    <div className="cast-placeholder">{c.name.charAt(0).toUpperCase()}</div>
                  )}
                  <span className="cast-name">{c.name}</span>
                </div>
              ))}
            </div>
          </div>
        )}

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

        <section className="trailer-block">
          <h2>Trailer</h2>
          {trailerLoading ? (
            <p className="muted">Loading trailer…</p>
          ) : trailer ? (
            <div className="trailer-frame">
              <div className="trailer-container">
                <iframe
                  key={trailer}
                  src={trailer}
                  title={`${item.title} trailer`}
                  allow="encrypted-media; picture-in-picture"
                  allowFullScreen
                  onError={() => {
                    // YouTube iframe may fail due to ad blockers or network issues
                    setTrailer(null);
                  }}
                />
              </div>
            </div>
          ) : (
            <p className="muted">No trailer is available for this title.</p>
          )}
        </section>

        <MediaRow title="More Like This" suffix={item.type} items={related.slice(0, 12)} />
      </div>
    </div>
  );
}
