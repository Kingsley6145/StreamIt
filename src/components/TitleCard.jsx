import { Link } from "react-router-dom";
import { imageFor } from "../data/catalog";

export default function TitleCard({ item }) {
  const art = item.art ?? { lines: [item.title], tone: "navy" };

  function hideImage(event) {
    event.currentTarget.style.display = "none";
  }

  return (
    <Link to={`/title/${item.id}`} className="title-card">
      <div className={`art tone-${art.tone} ink-${art.ink || "light"}`}>
        <img src={item.posterUrl || imageFor(item, 600)} alt="" onError={hideImage} />
        <div className="art-shade" />
        <div className="art-copy">
          {art.kicker && <span className="art-kicker">{art.kicker}</span>}
          <span className="art-title" style={{ fontSize: art.size || 28, letterSpacing: art.tracking }}>
            {art.lines.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </span>
        </div>
      </div>
      <span className="card-name">{item.title}</span>
      <span className="card-year">{item.year}</span>
    </Link>
  );
}
