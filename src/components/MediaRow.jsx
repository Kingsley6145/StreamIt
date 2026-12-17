import { useEffect, useRef, useState } from "react";
import { IconChevron } from "./Icons";
import TitleCard from "./TitleCard";

export default function MediaRow({ title, suffix, items }) {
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
    <section className="row">
      <div className="row-head">
        <h2>
          {title}
          {suffix && <span> - {suffix}</span>}
        </h2>
      </div>
      <div className="row-viewport">
        <div className="row-track" ref={trackRef} onScroll={update}>
          {items.map((item) => (
            <TitleCard key={item.id} item={item} />
          ))}
        </div>
        {edges.left && (
          <button type="button" className="row-arrow left" onClick={() => scroll(-1)} aria-label={`Scroll ${title} back`}>
            <IconChevron direction="left" />
          </button>
        )}
        {edges.right && (
          <button type="button" className="row-arrow right" onClick={() => scroll(1)} aria-label={`Scroll ${title} forward`}>
            <IconChevron />
          </button>
        )}
      </div>
    </section>
  );
}
