import { NavLink } from "react-router-dom";
import { IconAddons, IconHome, IconLibrary, IconSearch, IconSettings } from "./Icons";

const items = [
  { to: "/", label: "Home", icon: IconHome, end: true },
  { to: "/search", label: "Search", icon: IconSearch },
  { to: "/library", label: "Library", icon: IconLibrary },
  { to: "/addons", label: "Add-ons", icon: IconAddons },
  { to: "/settings", label: "Settings", icon: IconSettings },
];

export default function Sidebar() {
  return (
    <aside className="sidebar">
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
  );
}