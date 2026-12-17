import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { IconExpand } from "./Icons";
import Sidebar from "./Sidebar";

export default function Layout() {
  const location = useLocation();
  const [fullscreen, setFullscreen] = useState(Boolean(document.fullscreenElement));

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        setFullscreen(false);
      } else {
        await document.documentElement.requestFullscreen();
        setFullscreen(true);
      }
    } catch {
      setFullscreen(Boolean(document.fullscreenElement));
    }
  }

  return (
    <div className="shell">
      <Sidebar />
      <div className="shell-main" key={location.pathname}>
        <button
          type="button"
          className="expand-btn"
          onClick={toggleFullscreen}
          aria-label={fullscreen ? "Exit full screen" : "Full screen"}
        >
          <IconExpand />
        </button>
        <Outlet />
      </div>
    </div>
  );
}
