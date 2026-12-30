import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { backdropFor } from "../data/catalog";
import BadgeRow, { MetaLine } from "./BadgeRow";
import { IconChevron } from "./Icons";

export default function Hero({ items }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const dragStart = useRef(null);

  const goTo = (next) => setIndex(((next % items.length) + items.length) % items.length);

  useEffect(() => {
    if (paused || items.length < 2) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const timer = setInterval(() => {
      if (!document.hidden) {
        setIndex((current) => (current + 1) % items.length);
      }
    }, 7000);
    return () => clearInterval(timer);
  }, [paused, items.length]);

  if (!items.length) return null;
  const active = items[index];

  const onPointerDown = (event) => {
    if (event.target.closest("a, button")) return;
    dragStart.current = { x: event.clientX, moved: false };
    setPaused(true);
  };

  const onPointerMove = (event) => {
    if (!dragStart.current) return;
    const dx = event.clientX - dragStart.current.x;
    if (Math.abs(dx) > 10) dragStart.current.moved = true;
  };

  const onPointerUp = (event) => {
    const start = dragStart.current;
    dragStart.current = null;
    if (!start) return;
    const dx = event.clientX - start.x;
    if (Math.abs(dx) > 60) {
      goTo(index + (dx < 0 ? 1 : -1));
    } else if (!start.moved) {
      setPaused(false);
    }
  };

  return (
    <section
      className="hero"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => {
        setPaused(false);
        dragStart.current = null;
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        dragStart.current = null;
      }}
      aria-roledescription="carousel"
      aria-label="Featured"
    >
      {items.map((item, itemIndex) => (
        <div
          key={item.id}
          className={`hero-slide${itemIndex === index ? " active" : ""}`}
          style={{ "--tint": item.tint, "--pos": item.focus }}
          aria-hidden={itemIndex !== index}
        >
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
        </div>
      ))}
      <div className="hero-scrim" />
      <div className="hero-copy">
        {active.logo && active.type === "Movie" && (
          <div className="movie-logo">
            <img src={active.logo} alt={`${active.title} logo`} onError={(e) => { e.currentTarget.style.display = "none"; }} />
          </div>
        )}
        {!active.logo || active.type !== "Movie" ? <h1 className="hero-title">{active.title}</h1> : null}
        <MetaLine item={active} />
        <BadgeRow item={active} />
        <p className="hero-overview">{active.overview}</p>
        <Link className="btn-primary" to={`/title/${active.id}`}>
          View Details
        </Link>
      </div>
      <button
        type="button"
        className="hero-arrow left"
        onClick={() => goTo(index - 1)}
        aria-label="Previous featured title"
      >
        <IconChevron direction="left" />
      </button>
      <button
        type="button"
        className="hero-arrow right"
        onClick={() => goTo(index + 1)}
        aria-label="Next featured title"
      >
        <IconChevron />
      </button>
      <div className="hero-dots" role="tablist" aria-label="Featured titles">
        {items.map((item, itemIndex) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={itemIndex === index}
            aria-label={item.title}
            className={`hero-dot${itemIndex === index ? " active" : ""}`}
            onClick={() => goTo(itemIndex)}
          />
        ))}
      </div>
    </section>
  );
}
