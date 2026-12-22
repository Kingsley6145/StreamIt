export function IconHome({ active }) {
  if (active) {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M12 3.1 3.2 10.6V20c0 .5.4.9.9.9H9v-6.2h6V20.9h4.9c.5 0 .9-.4.9-.9v-9.4L12 3.1z"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
        d="M4 10.8 12 4l8 6.8V20a1 1 0 0 1-1 1h-5.2v-6.1H10.2V21H5a1 1 0 0 1-1-1v-9.2z"
      />
    </svg>
  );
}

export function IconSearch() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="11" cy="11" r="6.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="m16 16.2 4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function IconLibrary() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M7.2 6.2h10.2A1.6 1.6 0 0 1 19 7.8V18H8.2A1.6 1.6 0 0 1 6.6 16.4V6.2z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M9.2 6.1V5.2A1.4 1.4 0 0 1 10.6 3.8H18a1.6 1.6 0 0 1 1.6 1.6v8.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function IconForYou() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 3.1 3.2 10.6a1.6 1.6 0 0 0 0 2.8l8.8 7.5a1.6 1.6 0 0 0 2.4 0l8.8-7.5a1.6 1.6 0 0 0 0-2.8L14.4 3.1a1.6 1.6 0 0 0-2.4 0z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M12 7.6v6.8"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M9.2 11.5h5.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function IconSettings() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
        d="M12 3.4v2.1M12 18.5v2.1M4.8 6.6l1.6 1.4M17.6 16l1.6 1.4M3.4 12h2.1M18.5 12h2.1M4.8 17.4l1.6-1.4M17.6 8l1.6-1.4"
      />
    </svg>
  );
}

export function IconExpand() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        d="M9 4.5H5.2A.7.7 0 0 0 4.5 5.2V9M15 4.5h3.8a.7.7 0 0 1 .7.7V9M9 19.5H5.2a.7.7 0 0 1-.7-.7V15M15 19.5h3.8a.7.7 0 0 0 .7-.7V15"
      />
    </svg>
  );
}

export function IconPlay({ filled = false }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M8.5 6.8v10.4L18 12 8.5 6.8z"
        fill={filled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconBack() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M14.5 5.5 8 12l6.5 6.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconClose() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="m7 7 10 10M17 7 7 17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function IconAddons() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2Z"
      />
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 17v-6M16.5 5.5h-9"
      />
    </svg>
  );
}

export function IconHamburger() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 6h18v2H3zM3 12h18v2H3zM3 18h18v2H3z" fill="currentColor" />
    </svg>
  );
}

export function IconVolume({ muted = false }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M11.2 4.4 8.1 6.6H4.6a.6.6 0 0 0-.6.6v5.6a.6.6 0 0 0 .6.6h3.5l3.1 2.2a.6.6 0 0 0 .9-.5V4.9a.6.6 0 0 0-.9 0z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {muted ? (
        <path
          d="M14 9.4l5 5m0-5-5 5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      ) : (
        <>
          <path
            d="M15 9.2a4 4 0 0 1 0 5.6"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M17.2 7a7 7 0 0 1 0 10"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
}

export function IconChevron({ direction = "right" }) {
  const rotate = direction === "left" ? 180 : 0;
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" style={{ transform: `rotate(${rotate}deg)` }}>
      <path
        d="m9 5.5 7 6.5-7 6.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
