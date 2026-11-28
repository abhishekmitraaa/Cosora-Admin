import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { initTheme } from "./lib/theme";
import { installBrokenImageFallback } from "./lib/brokenImages";
import { reloadOnceForNewDeploy } from "./lib/newDeploy";
import "./index.css";

// Stamp the stored theme onto <html> BEFORE the first render, so a dark-mode
// admin never sees a frame of light chrome on load.
initTheme();
installBrokenImageFallback();

// A page loaded on demand whose file a deploy replaced while this tab was open: Vite reports it here. Reload once to
// fetch the new files instead of failing the navigation.
window.addEventListener("vite:preloadError", (event) => {
  if (reloadOnceForNewDeploy()) event.preventDefault();
});

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
