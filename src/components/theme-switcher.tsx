"use client";

import { useState, useSyncExternalStore } from "react";
import { isTheme, themes, type Theme } from "@/lib/themes";
const themeEvent = "webofxu-theme-change";
const backgroundKey = "webofxu-theme-background";

function readTheme(): Theme {
  const preview = new URLSearchParams(window.location.search).get("theme");
  if (isTheme(preview)) return preview;
  const saved = window.localStorage.getItem("webofxu-theme");
  return isTheme(saved) ? saved : "cyber";
}

function readServerTheme(): Theme {
  return "cyber";
}

function subscribeTheme(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(themeEvent, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(themeEvent, onStoreChange);
  };
}

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  window.localStorage.setItem("webofxu-theme", theme);
  window.dispatchEvent(new Event(themeEvent));
}

function readBackground() {
  return window.localStorage.getItem(backgroundKey) ?? "";
}

function cleanBackground(value: string) {
  const trimmed = value.trim();
  if (!trimmed || !(trimmed.startsWith("/") || /^https?:\/\//i.test(trimmed))) return "";
  return trimmed.replace(/["'\\\n\r]/g, "");
}

function applyBackground(value: string) {
  const cleaned = cleanBackground(value);
  if (cleaned) {
    document.documentElement.style.setProperty("--custom-background", `url("${cleaned}")`);
    window.localStorage.setItem(backgroundKey, cleaned);
  } else {
    document.documentElement.style.removeProperty("--custom-background");
    window.localStorage.removeItem(backgroundKey);
  }
  return cleaned;
}

export function ThemeSwitcher() {
  const theme = useSyncExternalStore(subscribeTheme, readTheme, readServerTheme);
  const [open, setOpen] = useState(false);
  const [background, setBackground] = useState("");

  function choose(next: Theme) {
    const url = new URL(window.location.href);
    if (url.searchParams.has("theme")) {
      url.searchParams.delete("theme");
      window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
    }
    applyTheme(next);
    setOpen(false);
  }

  function toggle() {
    if (!open) setBackground(readBackground());
    setOpen((value) => !value);
  }

  return (
    <div className="theme-switcher">
      <button className="icon-button" type="button" aria-label="选择主题" aria-expanded={open} onClick={toggle}>◐</button>
      {open ? (
        <div className="theme-menu" role="menu" aria-label="主题">
          <span>APPEARANCE / 06 THEMES</span>
          {themes.map((item) => (
            <button key={item.id} type="button" role="menuitemradio" aria-checked={theme === item.id} onClick={() => choose(item.id)}>
              <i className={`theme-swatch ${item.id}`} aria-hidden="true" />
              <span className="theme-copy"><b>{item.label}</b><small>{item.description}</small></span>{theme === item.id ? <em>✓</em> : null}
            </button>
          ))}
          <form className="theme-background" onSubmit={(event) => { event.preventDefault(); setBackground(applyBackground(background)); }}>
            <label htmlFor="theme-background">自定义背景图片</label>
            <div><input id="theme-background" value={background} onChange={(event) => setBackground(event.target.value)} placeholder="https://… 或 /images/bg.webp" /><button type="submit">应用</button></div>
            <button className="clear-background" type="button" onClick={() => { applyBackground(""); setBackground(""); }}>清除背景</button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
