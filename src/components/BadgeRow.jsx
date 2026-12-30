export default function BadgeRow({ item }) {
  const rating = Number(item.rating);
  const imdbScore = Number.isFinite(rating) ? rating.toFixed(1) : null;
  return (
    <div className="badges">
      {item.certification && <span className="chip">{item.certification}</span>}
      {item.status && <span className="chip">{item.status}</span>}
      {item.status && <span className="badge-plus">+</span>}
      {imdbScore && (
        <span className="imdb-lockup">
          <span className="imdb-mark">IMDb</span>
          <span>{imdbScore}</span>
        </span>
      )}
      <span className="chip">{item.language}</span>
    </div>
  );
}

export function MetaLine({ item }) {
  const parts = [item.type, item.genres[0], item.runtime, String(item.year)].filter(Boolean);
  return (
    <p className="meta-line">
      {parts.map((part, index) => (
        <span key={`${part}-${index}`}>
          {index > 0 && <i className="dot" />}
          {part}
        </span>
      ))}
    </p>
  );
}
