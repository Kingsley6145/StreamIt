import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "../firebase";
import AccountMark from "./AccountMark";
import { accountName, useAuth } from "../context/AuthContext";

export default function AuthBar() {
  const { user, ready } = useAuth();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);
  const location = useLocation();
  const isHome = location.pathname === "/";

  useEffect(() => {
    if (!open) return undefined;
    function onPointer(event) {
      if (!menuRef.current?.contains(event.target)) setOpen(false);
    }
    function onKey(event) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!ready) {
    return <span className="auth-bar-spacer" aria-hidden="true" />;
  }

  const name = accountName(user);

  if (!user) {
    return (
      <div className="auth-bar">
        <Link to="/login" className="auth-bar-link">
          Sign in
        </Link>
        <Link to="/signup" className="auth-bar-cta">
          Sign up
        </Link>
      </div>
    );
  }

  return (
    <>
      {isHome && (
        <div className="account-menu" ref={menuRef}>
          <button
            type="button"
            className="account-chip"
            aria-expanded={open}
            aria-haspopup="menu"
            onClick={() => setOpen((current) => !current)}
          >
            <AccountMark user={user} />
            <span className="account-chip-name">{name}</span>
          </button>
          {open && (
            <div className="account-pop" role="menu">
              <p className="account-pop-email">{user.email}</p>
              <Link to="/settings" role="menuitem" onClick={() => setOpen(false)}>
                Settings
              </Link>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  signOut(auth);
                }}
              >
                Sign out
              </button>
            </div>
          )}
        </div>
      )}
      {!isHome && <span className="auth-bar-spacer" aria-hidden="true" />}
    </>
  );
}
