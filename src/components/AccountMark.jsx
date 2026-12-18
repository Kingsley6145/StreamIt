import { useEffect, useState } from "react";
import { accountName } from "../context/AuthContext";
import { md5 } from "../utils/md5";

const COLORS = ["#1f7a4d", "#0f766e", "#1d4ed8", "#6d28d9", "#be185d", "#c2410c", "#a16207", "#0369a1"];

function colorFor(name) {
  let hash = 0;
  for (const char of name) hash = (hash * 33 + char.charCodeAt(0)) >>> 0;
  return COLORS[hash % COLORS.length];
}

function gravatarUrl(email) {
  const hash = md5(email.trim().toLowerCase());
  return `https://www.gravatar.com/avatar/${hash}?s=128&d=404`;
}

export default function AccountMark({ user }) {
  const name = accountName(user);
  const letter = name.trim().charAt(0).toUpperCase() || "?";
  const photo = user?.photoURL || (user?.email ? gravatarUrl(user.email) : "");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [photo]);

  if (photo && !failed) {
    return (
      <img
        className="account-mark"
        src={photo}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <span className="account-mark letter-avatar" style={{ background: colorFor(name) }} aria-hidden="true">
      {letter}
    </span>
  );
}
