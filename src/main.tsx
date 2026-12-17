import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Mvp } from "./mvp/app";
import "./styles.css";

createRoot(document.getElementById("root")!).render(<StrictMode><Mvp /></StrictMode>);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch((error) => {
      console.warn('BuildLife: offline setup failed', error);
    });
  });
}
