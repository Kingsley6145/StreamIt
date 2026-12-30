import { useEffect } from "react";
import { Link } from "react-router-dom";
import TitleCard from "../components/TitleCard";
import { useAuth } from "../context/AuthContext";
import { useAppState } from "../context/AppState";

export default function MyList() {
  const { user, ready } = useAuth();
  const { myList } = useAppState();

  useEffect(() => {
    document.title = "My List · StreamIt";
  }, []);

  return (
    <div className="page my-list-page">
      <header className="page-head">
        <h1>My List</h1>
        <p>Titles you saved to watch later.</p>
      </header>
      {!ready ? null : !user ? (
        <div className="empty-panel">
          <h2>Sign in to see your list</h2>
          <p>Saved titles stay with your account.</p>
          <Link className="btn-primary" to="/login">
            Sign in
          </Link>
        </div>
      ) : myList.length === 0 ? (
        <div className="empty-panel">
          <h2>Your list is empty</h2>
          <p>Save a title from its details page and it will show up here.</p>
          <Link className="btn-primary" to="/">
            Browse home
          </Link>
        </div>
      ) : (
        <section className="library-list">
          <div className="poster-grid">
            {myList.map((item) => (
              <TitleCard key={item.id} item={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}