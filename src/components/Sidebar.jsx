import { NavLink } from "react-router-dom";
import { useAppState } from "../context/AppState";
import { IconHome, IconLibrary, IconSearch, IconSettings } from "./Icons";

const items = [
  { to: "/", label: "Home", icon: IconHome, end: true },
  { to: "/search", label: "Search", icon: IconSearch },
  { to: "/library", label: "Library", icon: IconLibrary },
  { to: "/settings", label: "Settings", icon: IconSettings },
];

export default function Sidebar() {
  const { profileName } = useAppState();
  const name = profileName.trim() || "Guest";

  return (
    <aside className="sidebar">
      <NavLink to="/settings" className="profile" title="Profile">
        <img src="/avatar.svg" alt="" className="avatar" />
        <span className="profile-name">{name}</span>
      </NavLink>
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