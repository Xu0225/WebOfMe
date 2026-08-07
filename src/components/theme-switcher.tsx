"use client";

import { useState, useSyncExternalStore } from "react";

const themes = [
  { id: "cyber", label: "Cyber Obsidian" },
  { id: "minimal", label: "Midnight Minimal" },
  { id: "system", label: "跟随系统" },
] as const;

type Theme = (typeof themes)[number]["id"];
const themeEvent = "webofxu-theme-change";

function isTheme(value: string | null): value is Theme {
  return themes.some((item) => item.id === value);
}

function readTheme(): Theme {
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

export function ThemeSwitcher() {
  const theme = useSyncExternalStore(subscribeTheme, readTheme, readServerTheme);
  const [open, setOpen] = useState(false);

  function choose(next: Theme) {
    setOpen(false);
    applyTheme(next);
  }

  return (
    <div className="theme-switcher">
      <button className="icon-button" type="button" aria-label="选择主题" aria-expanded={open} onClick={() => setOpen((value) => !value)}>◐</button>
      {open ? (
        <div className="theme-menu" role="menu" aria-label="主题">
          <span>APPEARANCE</span>
          {themes.map((item) => (
            <button key={item.id} type="button" role="menuitemradio" aria-checked={theme === item.id} onClick={() => choose(item.id)}>
              <i className={`theme-swatch ${item.id}`} aria-hidden="true" />
              <b>{item.label}</b>{theme === item.id ? <em>✓</em> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
