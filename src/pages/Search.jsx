import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { IconSearch } from "../components/Icons";
import TitleCard from "../components/TitleCard";
import { useAppState } from "../context/AppState";
import { searchCatalog } from "../data/catalog";

const filters = ["All", "Movie", "Series", "Documentary", "Action", "Thriller", "Sci-Fi"];

export default function Search() {
  const { titles: catalogTitles } = useAppState();
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const filter = params.get("filter") ?? "All";
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);

  useEffect(() => {
    document.title = query ? `Search “${query}” · StreamIt` : "Search · StreamIt";
  }, [query]);

  useEffect(() => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }
    setSearchLoading(true);
    searchCatalog(query)
      .then((results) => {
        setSearchResults(results);
        setSearchLoading(false);
      })
      .catch((err) => {
        console.error("[search] Failed:", err);
        setSearchResults([]);
        setSearchLoading(false);
      });
  }, [query]);

  const results = useMemo(() => {
    if (searchLoading) return searchResults;
    if (query.trim()) return searchResults;

    const needle = query.trim().toLowerCase();
    return catalogTitles.filter((item) => {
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
  }, [catalogTitles, query, filter, searchResults, searchLoading]);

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
      {searchLoading && query.trim() && (
        <div className="page-head">
          <p className="muted">Searching…</p>
        </div>
      )}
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
