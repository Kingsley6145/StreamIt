import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useAppState } from "../context/AppState";
import { formatRuntime, imageFor, nextTitleId } from "../data/catalog";
import { getItemVideoUrl } from "../utils/tmdbVideo";
import { IconBack, IconExpand, IconPlay, IconVolume } from "../components/Icons";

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

const qualities = ["Auto", "720p", "1080p", "4K"];

function isEmbedUrl(url) {
  try {
    const host = new URL(url).hostname;
    return host.includes("youtube.com") || host.includes("youtu.be") || host.includes("vimeo.com");
  } catch {
    return false;
  }
}

// YouTube embed URL helper — extract the video key from various formats
function youTubeVideoKey(url) {
  try {
    const urlObj = new URL(url);
    // youtube.com/embed/VIDEO_KEY
    if (urlObj.pathname.startsWith("/embed/")) {
      return urlObj.pathname.split("/embed/")[1].split("?")[0];
    }
    // youtube.com/watch?v=VIDEO_KEY
    if (urlObj.pathname === "/watch") {
      return urlObj.searchParams.get("v");
    }
    // youtu.be/VIDEO_KEY
    if (urlObj.hostname === "youtu.be") {
      return urlObj.pathname.slice(1);
    }
    return null;
  } catch {
    return null;
  }
}

export default function Watch() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { getTitle, playback, setProgress, markWatched, autoplay, quality, setQuality } = useAppState();
  const item = getTitle(id);
  const videoRef = useRef(null);
  const lastWritten = useRef(0);
  const lastWrittenTime = useRef(0);
  const hideTimer = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [ui, setUi] = useState(true);
  const [showVolumePopup, setShowVolumePopup] = useState(false);
  const [errored, setErrored] = useState(false);
  const [videoSrc, setVideoSrc] = useState("");
  const [usingFallback, setUsingFallback] = useState(false);
  const didFetch = useRef(true); // start true so fetch runs on mount

  const season = Number(params.get("s") || item?.episodes?.[0]?.season || playback[id]?.season || 0);
  const episodeNumber = Number(params.get("e") || item?.episodes?.[0]?.episode || playback[id]?.episode || 0);
  const episode = item?.episodes?.find((entry) => entry.season === season && entry.episode === episodeNumber);

  // --- markWatched guard: only write when season/episode actually change ---
  useEffect(() => {
    if (!item) return undefined;
    document.title = `${item.title} · StreamIt`;
    const wanted = episode
      ? { season: episode.season, episode: episode.episode, episodeTitle: episode.title }
      : {};
    const existing = playback?.[item.id] ?? {};
    const isFirstPlay = Object.keys(existing).length === 0;
    if (isFirstPlay || existing.season !== wanted.season || existing.episode !== wanted.episode) {
      markWatched(item.id, wanted);
    }
  }, [item, episode, markWatched]);

  // --- keyboard shortcuts ---
  // Use inline logic instead of useCallback to avoid stale-closure + deps issues.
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
  }, [toggle, navigate, setMuted]);

  // --- volume sync ---
  useEffect(() => {
    const video = videoRef.current;
    if (video) video.volume = muted ? 0 : volume;
  }, [volume, muted]);

  // --- exit fullscreen when native back / popstate fires on mobile ---
  useEffect(() => {
    const onPopState = () => {
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        try {
          if (document.exitFullscreen) document.exitFullscreen();
          else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
        } catch {
          /* ignore */
        }
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // --- close volume popup when clicking outside ---
  useEffect(() => {
    if (!showVolumePopup) return undefined;
    const onDocClick = (event) => {
      const wrap = document.querySelector(".volume-popup-wrap");
      if (wrap && !wrap.contains(event.target)) setShowVolumePopup(false);
    };
    document.addEventListener("pointerdown", onDocClick);
    return () => document.removeEventListener("pointerdown", onDocClick);
  }, [showVolumePopup]);

  // --- fetch video source, guard against embed-page URLs from TMDB ---
  // TMDB /videos returns YouTube/Vimeo trailer embed-page URLs,
  // which a <video> element cannot play. We detect embed URLs and
  // auto-fallback to a direct MP4 (BigBuckBunny) so something plays.
  useEffect(() => {
    if (didFetch.current && !item) return;
    if (!didFetch.current && item) {
      // Retry: re-fetch after user clicked Retry
      didFetch.current = true;
    }
    if (item && !didFetch.current) {
      // Skip if we already successfully fetched
      return;
    }
    didFetch.current = false;

    ;(async () => {
      setUsingFallback(false);
      setErrored(false);

      try {
        const embedUrl = await getItemVideoUrl(item.id);
        if (embedUrl) {
          if (isEmbedUrl(embedUrl)) {
            // Embed-page URL won't play in <video>; fallback to MP4.
            setUsingFallback(true);
            setVideoSrc("https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4");
          } else {
            setVideoSrc(embedUrl);
          }
        } else {
          // No video from TMDB; fallback to BigBuckBunny.
          setUsingFallback(true);
          setVideoSrc("https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4");
        }
      } catch (err) {
        console.error("Failed to fetch video source:", err);
        setUsingFallback(true);
        setVideoSrc("https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4");
      }
    })();
  }, [item, didFetch]);

  // --- volume sync after mount ---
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
    // On mobile, entering fullscreen in landscape automatically when starting playback
    if (video.paused && isMobileDevice()) {
      enterFullscreenLandscape();
    }
    if (video.paused) {
      video.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    } else {
      video.pause();
      setPlaying(false);
      setUi(true);
    }
  }

  function toggleVolume() {
    if (!showVolumePopup) {
      setShowVolumePopup(true);
    } else {
      setMuted((value) => !value);
    }
  }

  function isMobileDevice() {
    return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
      (navigator.maxTouchPoints > 1 && window.matchMedia("(pointer: coarse)").matches);
  }

  async function enterFullscreenLandscape() {
    const node = document.querySelector(".watch");
    if (!node) return false;
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        // already fullscreen; just try to lock landscape
        await lockLandscape();
        return true;
      }
      const request = node.requestFullscreen || node.webkitRequestFullscreen;
      if (!request) return false;
      await request.call(node);
      await lockLandscape();
      return true;
    } catch {
      return false;
    }
  }

  async function lockLandscape() {
    try {
      if (screen.orientation && screen.orientation.lock) {
        await screen.orientation.lock("landscape");
      }
    } catch {
      /* orientation lock not supported or denied; ignore */
    }
  }

  async function toggleFullscreen() {
    const node = document.querySelector(".watch");
    if (!node) return;
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      } else {
        const request = node.requestFullscreen || node.webkitRequestFullscreen;
        if (request) await request.call(node);
        await lockLandscape();
      }
    } catch {
      /* fullscreen can be denied; controls still work */
    }
  }

  // Exit fullscreen when leaving the page / pressing back
  async function goBack() {
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      try {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      } catch {
        /* ignore */
      }
    }
    navigate(-1);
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
    if (Math.abs(ratio - lastWritten.current) > 0.01 ||
        Math.abs(video.currentTime - lastWrittenTime.current) > 5) {
      lastWritten.current = ratio;
      lastWrittenTime.current = video.currentTime;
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
    const rect = videoRef.current.getBoundingClientRect();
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

  // Determine video element — YouTube iframe vs direct <video>
  let videoElement;
  if (videoSrc) {
    if (isEmbedUrl(videoSrc) && youTubeVideoKey(videoSrc)) {
      const key = youTubeVideoKey(videoSrc);
      videoElement = (
        <iframe
          key={item.id}
          src={`https://www.youtube.com/embed/${key}?autoplay=1&controls=1`}
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
          style={{ width: "100%", height: "100%", border: 0 }}
          onError={() => {
            // YouTube iframe may fail due to ad blockers or network issues
            setUsingFallback(true);
            setVideoSrc("https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4");
          }}
        />
      );
    } else {
      videoElement = (
        <video
          key={item.id}
          ref={videoRef}
          src={videoSrc}
          playsInline
          onLoadedMetadata={onLoaded}
          onTimeUpdate={onTime}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={onEnded}
        />
      );
    }
  }

  return (
    <div className={`watch${ui ? " show-ui" : ""}`} onMouseMove={reveal} onClick={reveal}>
      {videoSrc ? videoElement : (
        <div className="watch-loading">Loading video...</div>
      )}
      <div className="watch-scrim" />
      {false && (
        <div className="watch-fallback-notice">
          <p>Showing preview video (TMDB has no playable video for this title)</p>
        </div>
      )}
      {errored && (
        <div className="watch-error">
          <h1>{item.title}</h1>
          <p>The video did not load. Check the connection and try again.</p>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              setErrored(false);
              didFetch.current = false;
              setVideoSrc("");
            }}
          >
            Retry
          </button>
        </div>
      )}
      <header className="watch-top">
        <button type="button" className="icon-btn" onClick={goBack} aria-label="Back">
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
          <span className="runtime-note">{formatRuntime(item.runtimeMinutes)}</span>
          <div className="watch-right-controls">
            <div className="volume-popup-wrap">
              <button
                type="button"
                className="icon-btn"
                onClick={toggleVolume}
                aria-label={muted ? "Unmute" : "Mute"}
              >
                <IconVolume muted={muted || volume === 0} />
              </button>
              {showVolumePopup && (
                <div className="volume-popup" role="dialog" aria-label="Volume">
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
                </div>
              )}
            </div>
            <button type="button" className="text-btn" onClick={cycleQuality}>
              {quality}
            </button>
            <button type="button" className="icon-btn" onClick={toggleFullscreen} aria-label="Full screen">
              <IconExpand />
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
