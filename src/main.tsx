import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Mvp } from "./mvp/app";
import "./styles.css";

const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
const applyTheme = () => {
  document.documentElement.dataset.theme = systemTheme.matches ? "dark" : "light";
  const background = getComputedStyle(document.documentElement).getPropertyValue("--color-background").trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", background);
};
applyTheme();
systemTheme.addEventListener("change", applyTheme);

createRoot(document.getElementById("root")!).render(<StrictMode><Mvp /></StrictMode>);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch((error) => {
      console.warn('BuildLife: offline setup failed', error);
    });
  });
}
