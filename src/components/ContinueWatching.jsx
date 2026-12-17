import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { imageFor, remainingLabel } from "../data/catalog";
import { IconChevron } from "./Icons";

function hideImage(event) {
  event.currentTarget.style.display = "none";
}

export default function ContinueWatching({ items }) {
  const trackRef = useRef(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  function update() {
    const track = trackRef.current;
    if (!track) return;
    setEdges({
      left: track.scrollLeft > 8,
      right: track.scrollLeft + track.clientWidth < track.scrollWidth - 8,
    });
  }

  useEffect(() => {
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [items]);

  function scroll(direction) {
    const track = trackRef.current;
    if (!track) return;
    track.scrollBy({
      left: direction * Math.round(track.clientWidth * 0.82),
      behavior: "smooth",
    });
  }

  if (!items?.length) return null;

  return (
    <section className="row continue-row">
      <div className="row-head">
        <h2>Continue Watching</h2>
      </div>
      <div className="row-viewport">
        <div className="row-track" ref={trackRef} onScroll={update}>
          {items.map((item) => {
            const playback = item.playback ?? {};
            const episode = playback.episode
              ? { season: playback.season, episode: playback.episode, title: playback.episodeTitle }
              : null;
            const progress = playback.progress ?? 0;
            return (
              <Link key={item.id} to={`/watch/${item.id}`} className="cw-card">
                <img src={imageFor(item, 800)} alt="" onError={hideImage} />
                <div className="cw-shade" />
                <span className="cw-time">{remainingLabel(item.runtimeMinutes, progress)}</span>
                <div className="cw-meta">
                  {episode && (
                    <span className="cw-ep">
                      S{episode.season} E{episode.episode}
                    </span>
                  )}
                  <strong>{item.title}</strong>
                  {episode?.title && <span className="cw-sub">{episode.title}</span>}
                </div>
                <span className="cw-progress">
                  <span style={{ width: `${Math.round(progress * 100)}%` }} />
                </span>
              </Link>
            );
          })}
        </div>
        {edges.left && (
          <button type="button" className="row-arrow left cw-arrow" onClick={() => scroll(-1)} aria-label="Scroll continue watching back">
            <IconChevron direction="left" />
          </button>
        )}
        {edges.right && (
          <button type="button" className="row-arrow right cw-arrow" onClick={() => scroll(1)} aria-label="Scroll continue watching forward">
            <IconChevron />
          </button>
        )}
      </div>
    </section>
  );
}
