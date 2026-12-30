import { useEffect } from "react";
import { Link } from "react-router-dom";
import ContinueWatching from "../components/ContinueWatching";
import TitleCard from "../components/TitleCard";
import { useAuth } from "../context/AuthContext";
import { useAppState } from "../context/AppState";

export default function Library() {
  const { user, ready } = useAuth();
  const { continueWatching, myList } = useAppState();

  useEffect(() => {
    document.title = "Library · StreamIt";
  }, []);

  const empty = continueWatching.length === 0 && myList.length === 0;

  return (
    <div className="page library-page">
      <header className="page-head">
        <h1>Library</h1>
        <p>
          {user
            ? "Pick up where you left off, or open something you saved."
            : "Sign in and your continue watching and My List show up here."}
        </p>
      </header>
      {!ready ? null : !user ? (
        <div className="empty-panel">
          <h2>Sign in to see your library</h2>
          <p>Continue watching and My List are saved to your account.</p>
          <Link className="btn-primary" to="/login">
            Sign in
          </Link>
        </div>
      ) : empty ? (
        <div className="empty-panel">
          <h2>Your library is empty</h2>
          <p>Save a title from its details page and it will show up here.</p>
          <Link className="btn-primary" to="/">
            Browse home
          </Link>
        </div>
      ) : (
        <>
          <ContinueWatching items={continueWatching} />
          <section className="library-list">
            <h2>My List</h2>
            {myList.length === 0 ? (
              <p className="muted">Nothing saved yet.</p>
            ) : (
              <div className="poster-grid">
                {myList.map((item) => (
                  <TitleCard key={item.id} item={item} />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
