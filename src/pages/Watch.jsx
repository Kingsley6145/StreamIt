import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useAppState } from "../context/AppState";
import { formatRuntime, imageFor, nextTitleId } from "../data/catalog";
import { IconBack, IconExpand, IconPlay } from "../components/Icons";

const PREVIEW_SRC =
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4";

const qualities = ["Auto", "720p", "1080p", "4K"];

function clock(seconds) {
  if (!Number.isFinite(seconds)) return "0:00";
  const total = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const mm = hours ? String(minutes).padStart(2, "0") : String(minutes);
  const ss = String(secs).padStart(2, "0");
  return hours ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
}

export default function Watch() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { getTitle, playback, setProgress, markWatched, autoplay, quality, setQuality } = useAppState();
  const item = getTitle(id);
  const videoRef = useRef(null);
  const lastWritten = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [ui, setUi] = useState(true);
  const [errored, setErrored] = useState(false);
  const hideTimer = useRef(0);

  const season = Number(params.get("s") || item?.episodes?.[0]?.season || playback[id]?.season || 0);
  const episodeNumber = Number(params.get("e") || item?.episodes?.[0]?.episode || playback[id]?.episode || 0);
  const episode = item?.episodes?.find((entry) => entry.season === season && entry.episode === episodeNumber);

  useEffect(() => {
    if (!item) return undefined;
    document.title = `${item.title} · StreamIt`;
    markWatched(item.id, episode
      ? { season: episode.season, episode: episode.episode, episodeTitle: episode.title }
      : {});
    return undefined;
  }, [item, episode, markWatched]);

  useEffect(() => {
    const onKey = (event) => {
      const video = videoRef.current;
      if (!video) return;
      if (event.key === " " || event.key.toLowerCase() === "k") {
        event.preventDefault();
        toggle();
      } else if (event.key === "ArrowRight") {
        video.currentTime = Math.min(video.duration || 0, video.currentTime + 5);
      } else if (event.key === "ArrowLeft") {
        video.currentTime = Math.max(0, video.currentTime - 5);
      } else if (event.key.toLowerCase() === "f") {
        toggleFullscreen();
      } else if (event.key.toLowerCase() === "m") {
        setMuted((value) => !value);
      } else if (event.key === "Escape" && !document.fullscreenElement) {
        navigate(-1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    const video = videoRef.current;
    if (video) video.volume = muted ? 0 : volume;
  }, [volume, muted]);

  function reveal() {
    setUi(true);
    window.clearTimeout(hideTimer.current);
    if (videoRef.current && !videoRef.current.paused) {
      hideTimer.current = window.setTimeout(() => setUi(false), 2600);
    }
  }

  function toggle() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    } else {
      video.pause();
      setPlaying(false);
      setUi(true);
    }
  }

  async function toggleFullscreen() {
    const node = document.querySelector(".watch");
    if (!node) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await node.requestFullscreen();
    } catch {
      /* fullscreen can be denied; controls still work */
    }
  }

  function onLoaded() {
    const video = videoRef.current;
    if (!video || !item) return;
    setDuration(video.duration || 0);
    setErrored(false);
    const existing = playback[item.id]?.progress ?? 0;
    if (existing > 0.02 && existing < 0.95) {
      video.currentTime = existing * (video.duration || 0);
    }
    video.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
  }

  function onTime() {
    const video = videoRef.current;
    if (!video || !item || !video.duration) return;
    setCurrent(video.currentTime);
    const ratio = video.currentTime / video.duration;
    if (Math.abs(ratio - lastWritten.current) > 0.01) {
      lastWritten.current = ratio;
      setProgress(item.id, ratio);
    }
  }

  function onEnded() {
    if (!item) return;
    setPlaying(false);
    setProgress(item.id, 0.99);
    if (autoplay) {
      navigate(`/watch/${nextTitleId(item.id)}`);
    } else {
      setUi(true);
    }
  }

  function seek(event) {
    const video = videoRef.current;
    if (!video || !duration) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    video.currentTime = ratio * duration;
  }

  function cycleQuality() {
    const index = qualities.indexOf(quality);
    setQuality(qualities[(index + 1) % qualities.length]);
  }

  if (!item) {
    return (
      <div className="watch missing">
        <p>This title is not in the catalog.</p>
        <button type="button" className="btn-primary" onClick={() => navigate("/")}>
          Home
        </button>
      </div>
    );
  }

  return (
    <div className={`watch${ui ? " show-ui" : ""}`} onMouseMove={reveal} onClick={reveal}>
      <video
        key={item.id}
        ref={videoRef}
        src={PREVIEW_SRC}
        poster={imageFor(item, 1600)}
        playsInline
        onLoadedMetadata={onLoaded}
        onTimeUpdate={onTime}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={onEnded}
        onError={() => setErrored(true)}
      />
      <div className="watch-scrim" />
      {errored && (
        <div className="watch-error">
          <h1>{item.title}</h1>
          <p>The preview video did not load. Check the connection and try again.</p>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              setErrored(false);
              const video = videoRef.current;
              if (!video) return;
              video.load();
            }}
          >
            Retry
          </button>
        </div>
      )}
      <header className="watch-top">
        <button type="button" className="icon-btn" onClick={() => navigate(-1)} aria-label="Back">
          <IconBack />
        </button>
        <div>
          <h1>{item.title}</h1>
          {episode && (
            <p>
              S{episode.season} E{episode.episode} · {episode.title}
            </p>
          )}
        </div>
      </header>
      <button type="button" className={`watch-center${playing ? " hidden" : ""}`} onClick={toggle} aria-label={playing ? "Pause" : "Play"}>
        <IconPlay filled />
      </button>
      <footer className="watch-bar">
        <button type="button" className="seek" onClick={seek} aria-label="Seek">
          <span style={{ width: duration ? `${(current / duration) * 100}%` : "0%" }} />
        </button>
        <div className="watch-controls">
          <button type="button" className="icon-btn" onClick={toggle} aria-label={playing ? "Pause" : "Play"}>
            {playing ? <span className="pause-icon" /> : <IconPlay filled />}
          </button>
          <span className="time">
            {clock(current)} / {clock(duration)}
          </span>
          <span className="watch-title">{item.title}</span>
          <label className="volume">
            <button type="button" className="text-btn" onClick={() => setMuted((value) => !value)}>
              {muted || volume === 0 ? "Muted" : "Vol"}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={muted ? 0 : volume}
              aria-label="Volume"
              onChange={(event) => {
                setVolume(Number(event.target.value));
                setMuted(false);
              }}
            />
          </label>
          <button type="button" className="text-btn" onClick={cycleQuality}>
            {quality}
          </button>
          <span className="runtime-note">{formatRuntime(item.runtimeMinutes)}</span>
          <button type="button" className="icon-btn" onClick={toggleFullscreen} aria-label="Full screen">
            <IconExpand />
          </button>
        </div>
      </footer>
    </div>
  );
}
