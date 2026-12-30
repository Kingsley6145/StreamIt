import { useState, useRef, useEffect } from "react";
import { NavLink } from "react-router-dom";
import {
  IconHome,
  IconLibrary,
  IconSearch,
  IconSettings,
  IconAddons,
  IconHamburger,
  IconClose,
} from "./Icons";

const items = [
  { to: "/", label: "Home", icon: IconHome, end: true },
  { to: "/search", label: "Search", icon: IconSearch },
  { to: "/library", label: "Library", icon: IconLibrary },
  { to: "/addons", label: "Add-ons", icon: IconAddons },
  { to: "/settings", label: "Settings", icon: IconSettings },
];

export default function Sidebar() {
  const [open, setOpen] = useState(false);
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

  return (
    <>
      {/* Mobile hamburger button — top left, no background */}
      {!open && (
        <button
          type="button"
          className={`menu-btn${showActions ? "" : " hide-top-actions"}`}
          aria-label="Open menu"
          onClick={() => setOpen(true)}
        >
          <IconHamburger />
        </button>
      )}

      {/* Mobile sidebar overlay */}
      {open && (
        <>
          <div
            className="sidebar-overlay"
            onClick={() => setOpen(false)}
          />
          <aside className={`sidebar-mobile${open ? " open" : ""}`}>
            <button
              type="button"
              className="menu-close"
              aria-label="Close menu"
              onClick={() => setOpen(false)}
            >
              <IconClose />
            </button>
            <nav className="side-nav" aria-label="Primary">
              {items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}
                  onClick={() => setOpen(false)}
                >
                  {({ isActive }) => (
                    <>
                      <item.icon active={isActive} />
                      <span className="nav-label">{item.label}</span>
                    </>
                  )}
                </NavLink>
              ))}
            </nav>
          </aside>
        </>
      )}

      {/* Desktop sidebar */}
      <aside className="sidebar sidebar-desktop">
        <nav className="side-nav" aria-label="Primary">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}
            >
              {({ isActive }) => (
                <>
                  <item.icon active={isActive} />
                  <span className="nav-label">{item.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  );
}
