import { useState, useRef, useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import AuthBar from "./AuthBar";
import { IconExpand } from "./Icons";
import Sidebar from "./Sidebar";

export default function Layout() {
  const location = useLocation();
  const [fullscreen, setFullscreen] = useState(Boolean(document.fullscreenElement));
  const [showActions, setShowActions] = useState(true);
  const lastScrollRef = useRef(0);

  useEffect(() => {
    let ticking = false;
    function handleScroll() {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const currentScroll = window.pageYOffset || document.documentElement.scrollTop;
          if (currentScroll > lastScrollRef.current && currentScroll > 20) {
            setShowActions(false);
          } else {
            setShowActions(true);
          }
          lastScrollRef.current = currentScroll;
          ticking = false;
        });
        ticking = true;
      }
    }
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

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
      <div className={`shell-main${location.pathname === "/" ? " home" : ""}`} key={location.pathname}>
        <div className={`top-actions${showActions ? "" : " hide-top-actions"}`}>
          <AuthBar />
          <button
            type="button"
            className="expand-btn"
            onClick={toggleFullscreen}
            aria-label={fullscreen ? "Exit full screen" : "Full screen"}
          >
            <IconExpand />
          </button>
        </div>
        <Outlet />
      </div>
    </div>
  );
}
