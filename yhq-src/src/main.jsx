import { createRoot } from "react-dom/client";
import "@fontsource/barlow/400.css";
import "@fontsource/barlow/600.css";
import "@fontsource/barlow/700.css";
import "@fontsource/barlow-condensed/700.css";
import "@fontsource/barlow-condensed/800.css";
import "./index.css";
import App from "./App.jsx";
createRoot(document.getElementById("root")).render(<App />);

/* Saytga yangi versiya chiqqan boʻlsa, ochiq qolgan sahifa oʻzi yangilanadi. Oʻyin yoki test oʻrtasida sahifa almashtirilmaydi */
if (import.meta.env.PROD) {
  const mine = document.querySelector('script[type="module"][src*="index-"]')?.getAttribute("src")?.split("/").pop(); let last = 0;
  const check = async busy => {
    if (!mine || busy || Date.now() - last < 60000) return; last = Date.now();
    try {
      const now = (await (await fetch(import.meta.env.BASE_URL + "index.html", { cache: "no-store" })).text()).match(/index-[\w-]+\.js/)?.[0];
      if (now && now !== mine && sessionStorage.getItem("yhq_versiya") !== now) { sessionStorage.setItem("yhq_versiya", now); location.reload(); }
    } catch { /* internet yoʻq */ }
  };
  const inWork = () => /missiya\/|bilet\/|imtihon|bolim\/|xato/.test(location.hash);
  check(false); window.addEventListener("hashchange", () => check(false)); document.addEventListener("visibilitychange", () => { if (!document.hidden) check(inWork()); });
}
