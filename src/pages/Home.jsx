import { useEffect } from "react";
import ContinueWatching from "../components/ContinueWatching";
import Hero from "../components/Hero";
import MediaRow from "../components/MediaRow";
import { useAppState } from "../context/AppState";

export default function Home() {
  const { titles: catalogTitles, catalogLoading, continueWatching } = useAppState();

  useEffect(() => {
    document.title = "StreamIt";
  }, []);

  if (catalogLoading) {
    return (
      <div className="page">
        <header className="page-head">
          <h1>StreamIt</h1>
          <p>Loading catalog…</p>
        </header>
      </div>
    );
  }

  const movies = catalogTitles.filter((t) => t.type === "Movie");
  const series = catalogTitles.filter((t) => t.type === "Series");
  const docs = catalogTitles.filter((t) => t.type === "Documentary");

  const featuredIds = movies.slice(0, 7).map((t) => t.id);
  const trendingMovieIds = movies.slice(0, 12).map((t) => t.id);
  const trendingSeriesIds = series
  .slice()
  .sort((a, b) => (b.rating || 0) - (a.rating || 0))
  .slice(0, 20)
  .map((t) => t.id);
  const documentaryIds = docs.slice(0, 8).map((t) => t.id);
  const mixedIds = [...movies, ...series, ...docs].sort(() => Math.random() - 0.5).map((t) => t.id);

  const actionIds = catalogTitles
    .filter((t) => t.genres.includes("Action"))
    .slice(0, 12)
    .map((t) => t.id);
  const thrillerIds = catalogTitles
    .filter((t) => t.genres.includes("Thriller"))
    .slice(0, 12)
    .map((t) => t.id);
  const sciFiIds = catalogTitles
    .filter((t) => t.genres.includes("Sci-Fi"))
    .slice(0, 12)
    .map((t) => t.id);

  const titlesByIds = (ids) => ids.map((id) => catalogTitles.find((t) => t.id === id)).filter(Boolean);

  return (
    <div className="home">
      <Hero items={titlesByIds(featuredIds)} />
      <div className="home-rows">
        <ContinueWatching items={continueWatching} />
        <MediaRow title="Trending Movies" suffix="Movies" items={titlesByIds(trendingMovieIds)} />
        <MediaRow title="Trending Series" suffix="Series" items={titlesByIds(trendingSeriesIds)} />
        <MediaRow title="Documentaries" suffix="Docs" items={titlesByIds(documentaryIds)} />
        <MediaRow title="For You" suffix="Mixed" items={titlesByIds(mixedIds)} />
        <MediaRow title="Action" suffix="" items={titlesByIds(actionIds)} />
        <MediaRow title="Thriller" suffix="" items={titlesByIds(thrillerIds)} />
        <MediaRow title="Sci-Fi" suffix="" items={titlesByIds(sciFiIds)} />
      </div>
    </div>
  );
}
