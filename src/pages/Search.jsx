import { useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { IconSearch } from "../components/Icons";
import TitleCard from "../components/TitleCard";
import { useAppState } from "../context/AppState";

const filters = ["All", "Movie", "Series", "Documentary", "Action", "Thriller", "Sci-Fi"];

export default function Search() {
  const { titles } = useAppState();
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const filter = params.get("filter") ?? "All";

  useEffect(() => {
    document.title = query ? `Search “${query}” · StreamIt` : "Search · StreamIt";
  }, [query]);

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return titles.filter((item) => {
      const matchesFilter =
        filter === "All" ||
        item.type === filter ||
        item.genres.some((genre) => genre.toLowerCase() === filter.toLowerCase());
      if (!matchesFilter) return false;
      if (!needle) return true;
      return (
        item.title.toLowerCase().includes(needle) ||
        item.overview.toLowerCase().includes(needle) ||
        item.genres.join(" ").toLowerCase().includes(needle)
      );
    });
  }, [titles, query, filter]);

  function update(next) {
    const merged = { q: query, filter, ...next };
    const clean = {};
    if (merged.q) clean.q = merged.q;
    if (merged.filter && merged.filter !== "All") clean.filter = merged.filter;
    setParams(clean, { replace: true });
  }

  return (
    <div className="page">
      <header className="page-head">
        <h1>Search</h1>
        <label className="search-field">
          <IconSearch />
          <input
            autoFocus
            value={query}
            onChange={(event) => update({ q: event.target.value })}
            placeholder="Titles, genres, people"
            aria-label="Search titles"
          />
        </label>
        <div className="filter-row" role="tablist" aria-label="Filters">
          {filters.map((item) => (
            <button
              key={item}
              type="button"
              className={`filter-chip${filter === item ? " active" : ""}`}
              onClick={() => update({ filter: item })}
            >
              {item}
            </button>
          ))}
        </div>
      </header>
      <p className="result-count">
        {results.length} {results.length === 1 ? "title" : "titles"}
      </p>
      {results.length === 0 ? (
        <div className="empty-panel">
          <h2>No matches</h2>
          <p>Try another title or clear the filter.</p>
        </div>
      ) : (
        <div className="poster-grid">
          {results.map((item) => (
            <TitleCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
