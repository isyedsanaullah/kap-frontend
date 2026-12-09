// src/main.jsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";

// Stale-chunk protection after deploys when Service Worker / browser holds an old shell
const PRELOAD_RELOAD_KEY = "kap_preload_reloaded";
window.addEventListener("vite:preloadError", (event) => {
  if (!navigator.onLine) return;
  if (!sessionStorage.getItem(PRELOAD_RELOAD_KEY)) {
    event.preventDefault();
    sessionStorage.setItem(PRELOAD_RELOAD_KEY, "1");
    window.location.reload();
  }
});
window.setTimeout(() => {
  try {
    sessionStorage.removeItem(PRELOAD_RELOAD_KEY);
  } catch {
    // ignore storage errors
  }
}, 15000);

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
