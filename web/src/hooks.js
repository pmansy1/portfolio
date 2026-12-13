import { useCallback, useEffect, useRef, useState } from "react";
import { fetchProfile } from "./api.js";

export const SCREENS = ["messages", "projects", "notes", "contacts", "settings", "voice"];
const ALIASES = { photos: "projects" }; // old links keep working

const screenFromHash = () => {
  const raw = window.location.hash.replace(/^#/, "");
  const name = ALIASES[raw] ?? raw;
  return SCREENS.includes(name) ? name : "home";
};

/** The open screen lives in the URL hash, so the browser's back button goes home. */
export function useScreen() {
  const [screen, setScreen] = useState(screenFromHash);
  useEffect(() => {
    const onHash = () => setScreen(screenFromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  const go = useCallback((name) => {
    window.location.hash = name === "home" ? "" : name;
    setScreen(name === "home" ? "home" : name);
  }, []);
  return [screen, go];
}

/** Loads /api/profile once; `retry` loads it again after a failure. */
export function useProfile(fetchImpl) {
  const [state, setState] = useState({ profile: null, error: null, loading: true });
  const load = useCallback(() => {
    setState({ profile: null, error: null, loading: true });
    fetchProfile(fetchImpl)
      .then((profile) => setState({ profile, error: null, loading: false }))
      .catch((err) => setState({ profile: null, error: err.message, loading: false }));
  }, [fetchImpl]);
  useEffect(load, [load]);
  return { ...state, retry: load };
}

const THEME_KEY = "theme";

/** "system" leaves the OS setting in charge; "light"/"dark" override it for this visit. */
export function useTheme() {
  const [theme, setTheme] = useState(() => sessionStorage.getItem(THEME_KEY) ?? "system");
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "system") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", theme);
    sessionStorage.setItem(THEME_KEY, theme);
  }, [theme]);
  return [theme, setTheme];
}

/** "9:41"-style clock for the status bar. */
export function useClock() {
  const fmt = () => new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }).replace(/\s?[AP]M$/i, "");
  const [time, setTime] = useState(fmt);
  useEffect(() => {
    const id = setInterval(() => setTime(fmt()), 30_000);
    return () => clearInterval(id);
  }, []);
  return time;
}

/** Press to start, press again to stop; calls onRecording(blob, type) when done. */
export function useRecorder(onRecording) {
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState(null);
  const recorder = useRef(null);

  const start = useCallback(async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("This browser can't record audio. Try typing instead.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "audio/mp4";
      const chunks = [];
      const rec = new MediaRecorder(stream, { mimeType: type });
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        onRecording(new Blob(chunks, { type }), type);
      };
      rec.start();
      recorder.current = rec;
      setRecording(true);
    } catch {
      setError("Microphone access was blocked. Try typing instead.");
    }
  }, [onRecording]);

  const stop = useCallback(() => {
    recorder.current?.stop();
    recorder.current = null;
    setRecording(false);
  }, []);

  return { recording, error, toggle: recording ? stop : start };
}
