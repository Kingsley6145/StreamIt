import { useEffect, useMemo } from "react";
import ContinueWatching from "../components/ContinueWatching";
import Hero from "../components/Hero";
import MediaRow from "../components/MediaRow";
import { useAppState } from "../context/AppState";
import { documentaryIds, featuredIds, titles, titlesByIds, trendingMovieIds, trendingSeriesIds } from "../data/catalog";

export default function Home() {
  const { continueWatching } = useAppState();

  useEffect(() => {
    document.title = "StreamIt";
  }, []);

  const mixedIds = useMemo(() => {
    const movies = titles.filter(t => t.type === "Movie").map(t => t.id);
    const series = titles.filter(t => t.type === "Series").map(t => t.id);
    const docs = titles.filter(t => t.type === "Documentary").map(t => t.id);
    const combined = [...movies, ...series, ...docs].sort(() => Math.random() - 0.5);
    return combined;
  }, []);

  return (
    <div className="home">
      <Hero items={titlesByIds(featuredIds)} />
      <div className="home-rows">
        <ContinueWatching items={continueWatching} />
        <MediaRow title="Trending Movies" suffix="Movies" items={titlesByIds(trendingMovieIds)} />
        <MediaRow title="Trending Series" suffix="Series" items={titlesByIds(trendingSeriesIds)} />
        <MediaRow title="Documentaries" suffix="Docs" items={titlesByIds(documentaryIds)} />
        <MediaRow title="For You" suffix="Mixed" items={titlesByIds(mixedIds)} />
      </div>
    </div>
  );
}
