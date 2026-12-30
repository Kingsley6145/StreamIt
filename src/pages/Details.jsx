import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import MediaRow from "../components/MediaRow";
import { IconExpand, IconPlay } from "../components/Icons";
import { useAuth } from "../context/AuthContext";
import { useAppState } from "../context/AppState";
import { backdropFor, getMovieDetails, getTvDetails, getSeasonEpisodes, getMovieLogos } from "../data/catalog";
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

  const heroRef = useRef(null);

  useEffect(() => {
    const onScroll = () => {
      const scrolled = window.pageYOffset || document.documentElement.scrollTop;
      const opacity = Math.min(1, scrolled / 150);
      const hero = heroRef.current;
      if (hero) hero.style.opacity = opacity;
    };
    // set initial opacity
    const initial = Math.min(1, (window.pageYOffset || document.documentElement.scrollTop) / 150);
    if (heroRef.current) heroRef.current.style.opacity = initial;
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const [details, setDetails] = useState(null);
  const [seasons, setSeasons] = useState([]);
  const [selectedSeason, setSelectedSeason] = useState(null);
  const [seasonEpisodes, setSeasonEpisodes] = useState([]);
  const [seasonLoading, setSeasonLoading] = useState(false);
  const [seasonDropdownOpen, setSeasonDropdownOpen] = useState(false);
  const movieLogo = item?.logo || null;
  const [trailer, setTrailer] = useState(null);
  const [trailerLoading, setTrailerLoading] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [trailerPopupOpen, setTrailerPopupOpen] = useState(false);
  const seasonCount = seasons.find((s) => s.seasonNumber === selectedSeason)?.episodeCount ?? 0;

  useEffect(() => {
    if (!seasonDropdownOpen) return;
    const onClickOutside = () => setSeasonDropdownOpen(false);
    const t = setTimeout(() => document.addEventListener("click", onClickOutside, { once: true }), 0);
    return () => {
      clearTimeout(t);
      document.removeEventListener("click", onClickOutside);
    };
  }, [seasonDropdownOpen]);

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
        setSeasons(d.seasons || []);
        const first = (d.seasons || []).find((s) => s.seasonNumber > 0);
        if (first) {
          setSelectedSeason(first.seasonNumber);
          setSeasonLoading(true);
          const eps = await getSeasonEpisodes(item.id, first.seasonNumber);
          setSeasonEpisodes(eps);
          setSeasonLoading(false);
        }
      }
    })();
  }, [item]);

  async function loadSeason(seasonNumber) {
    setSelectedSeason(seasonNumber);
    setSeasonEpisodes([]);
    setSeasonLoading(true);
    const eps = await getSeasonEpisodes(item.id, seasonNumber);
    setSeasonEpisodes(eps);
    setSeasonLoading(false);
  }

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
          ref={heroRef}
        />
        <div className="hero-tint" />
        <div className="hero-scrim" />
      </section>

      <div className="details-content">
        <div className="hero-copy details-copy">
          {movieLogo && item.type === "Movie" && (
            <div className="movie-logo">
              <img src={movieLogo} alt={`${item.title} logo`} onError={(e) => { e.currentTarget.style.display = "none"; }} />
            </div>
          )}
          {!movieLogo || item.type !== "Movie" ? <h1 className="hero-title">{item.title}</h1> : null}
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

        {/* Seasons + Episodes */}
        {item.type === "Series" && details && seasons.length > 0 && (
          <section className="seasons-block">
            <h2>Seasons</h2>
            <div
              className={`season-picker${seasonDropdownOpen ? " open" : ""}`}
              onClick={(e) => { e.stopPropagation(); setSeasonDropdownOpen(!seasonDropdownOpen); }}
            >
              <button type="button" className="season-picker-trigger">
                <span className="season-label">{selectedSeason ? `Season ${selectedSeason}` : `Season ${seasons[0]?.seasonNumber ?? 1}`}</span>
                <span className="season-count">({seasonCount} eps)</span>
                <span className="season-arrow">▾</span>
              </button>
              {seasonDropdownOpen && (
                <div className="season-list">
                  {seasons.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className={`season-option${selectedSeason === s.seasonNumber ? " active" : ""}`}
                      onClick={(e) => { e.stopPropagation(); loadSeason(s.seasonNumber); setSeasonDropdownOpen(false); }}
                    >
                      Season {s.seasonNumber}
                      <span className="season-option-count">{s.episodeCount} eps</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            {seasonLoading && <p className="muted">Loading episodes…</p>}
            {!seasonLoading && seasonEpisodes.length > 0 && (
              <div className="episodes-row">
                {seasonEpisodes.map((episode) => (
                  <div
                    key={`${episode.season}-${episode.episode}`}
                    className="episode-item"
                    onClick={() => navigate(`/watch/${item.id}?s=${episode.season}&e=${episode.episode}`)}
                  >
                    <div className="episode-card">
                      {episode.stillPath ? (
                        <img src={episode.stillPath} alt="" onError={(e) => { e.currentTarget.style.opacity = "0"; }} />
                      ) : (
                        <div className="episode-placeholder" />
                      )}
                    </div>
                    <div className="episode-title">
                      <span className="ep-index">Ep {episode.episode}{episode.title ? ` - ${episode.title}` : ""}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        <section className="trailer-block">
          <h2>Trailer</h2>
          {trailerLoading ? (
            <p className="muted">Loading trailer…</p>
          ) : trailer ? (
            <>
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
                <button
                  type="button"
                  className="trailer-frame-overlay"
                  onClick={() => setTrailerPopupOpen(true)}
                  aria-label="Open trailer full screen"
                >
                  ▶
                </button>
              </div>
              {trailerPopupOpen && (
                <div className="trailer-popup" role="dialog" aria-label={`${item.title} trailer`}>
                  <button type="button" className="trailer-popup-close" onClick={() => setTrailerPopupOpen(false)} aria-label="Close trailer">
                    ✕
                  </button>
                  <div className="trailer-popup-content">
                    <iframe src={trailer} title={`${item.title} trailer`} allow="encrypted-media; picture-in-picture" allowFullScreen />
                  </div>
                </div>
              )}
            </>
          ) : (
            <p className="muted">No trailer is available for this title.</p>
          )}
        </section>

        <MediaRow title="More Like This" suffix={item.type} items={related.slice(0, 12)} />
      </div>
    </div>
  );
}
