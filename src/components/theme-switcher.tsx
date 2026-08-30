"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { isTheme, themes, type Theme } from "@/lib/themes";
const themeKey = "webofme-theme";
const themeEvent = "webofme-theme-change";
const backgroundKey = "webofme-theme-background";
const accentKey = "webofme-theme-accent";
const strengthKey = "webofme-theme-background-strength";
const legacyKeys = {
  theme: "webofxu-theme",
  background: "webofxu-theme-background",
  accent: "webofxu-theme-accent",
  strength: "webofxu-theme-background-strength",
};
type BackgroundStrength = "soft" | "balanced" | "vivid";

function readTheme(): Theme {
  const preview = new URLSearchParams(window.location.search).get("theme");
  if (isTheme(preview)) return preview;
  const saved = window.localStorage.getItem(themeKey) ?? window.localStorage.getItem(legacyKeys.theme);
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
  window.localStorage.setItem(themeKey, theme);
  window.dispatchEvent(new Event(themeEvent));
}

function readBackground() {
  return window.localStorage.getItem(backgroundKey) ?? window.localStorage.getItem(legacyKeys.background) ?? "";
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

function accentContrast(value: string) {
  const [red, green, blue] = [value.slice(1, 3), value.slice(3, 5), value.slice(5, 7)].map((part) => Number.parseInt(part, 16));
  return (red * 299 + green * 587 + blue * 114) / 1000 < 145 ? "#ffffff" : "#061311";
}

function applyAccent(value: string) {
  const accent = /^#[0-9a-f]{6}$/i.test(value) ? value : "";
  for (const property of ["--accent", "--accent-soft", "--glow", "--accent-contrast"]) document.documentElement.style.removeProperty(property);
  if (accent) {
    document.documentElement.style.setProperty("--accent", accent);
    document.documentElement.style.setProperty("--accent-soft", `color-mix(in srgb, ${accent} 12%, transparent)`);
    document.documentElement.style.setProperty("--glow", `color-mix(in srgb, ${accent} 20%, transparent)`);
    document.documentElement.style.setProperty("--accent-contrast", accentContrast(accent));
    window.localStorage.setItem(accentKey, accent);
  } else window.localStorage.removeItem(accentKey);
  return accent;
}

function applyStrength(value: BackgroundStrength | "") {
  const strengths = { soft: [88, 97], balanced: [72, 92], vivid: [48, 78] } as const;
  document.documentElement.style.removeProperty("--image-shade-top");
  document.documentElement.style.removeProperty("--image-shade-bottom");
  if (value) {
    document.documentElement.style.setProperty("--image-shade-top", `${strengths[value][0]}%`);
    document.documentElement.style.setProperty("--image-shade-bottom", `${strengths[value][1]}%`);
    window.localStorage.setItem(strengthKey, value);
  } else window.localStorage.removeItem(strengthKey);
}

export function ThemeSwitcher() {
  const theme = useSyncExternalStore(subscribeTheme, readTheme, readServerTheme);
  const [open, setOpen] = useState(false);
  const [background, setBackground] = useState("");
  const [accent, setAccent] = useState("#6ee7d8");
  const [strength, setStrength] = useState<BackgroundStrength>("balanced");
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    menuRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
    function closeOnInteraction(event: KeyboardEvent | PointerEvent) {
      if (event instanceof KeyboardEvent && event.key === "Escape") { setOpen(false); buttonRef.current?.focus(); }
      if (event instanceof PointerEvent && !rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("keydown", closeOnInteraction);
    document.addEventListener("pointerdown", closeOnInteraction);
    return () => { document.removeEventListener("keydown", closeOnInteraction); document.removeEventListener("pointerdown", closeOnInteraction); };
  }, [open]);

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
    if (!open) {
      setBackground(readBackground());
      setAccent(window.localStorage.getItem(accentKey) ?? getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() ?? "#6ee7d8");
      const savedStrength = window.localStorage.getItem(strengthKey) ?? window.localStorage.getItem(legacyKeys.strength);
      setStrength(savedStrength === "soft" || savedStrength === "vivid" ? savedStrength : "balanced");
    }
    setOpen((value) => !value);
  }

  return (
    <div className="theme-switcher" ref={rootRef}>
      <button ref={buttonRef} className="icon-button" type="button" aria-label="选择主题" aria-expanded={open} aria-controls="theme-menu" onClick={toggle}>◐</button>
      {open ? (
        <div id="theme-menu" ref={menuRef} className="theme-menu" role="dialog" aria-label="主题与外观设置">
          <span>APPEARANCE / 06 THEMES</span>
          {themes.map((item) => (
            <button key={item.id} type="button" aria-pressed={theme === item.id} onClick={() => choose(item.id)}>
              <i className={`theme-swatch ${item.id}`} aria-hidden="true" />
              <span className="theme-copy"><b>{item.label}</b><small>{item.description}</small></span>{theme === item.id ? <em>✓</em> : null}
            </button>
          ))}
          <form className="theme-background" onSubmit={(event) => { event.preventDefault(); setBackground(applyBackground(background)); }}>
            <label htmlFor="theme-background">自定义背景图片</label>
            <div><input id="theme-background" value={background} onChange={(event) => setBackground(event.target.value)} placeholder="https://… 或 /images/bg.webp" /><button type="submit">应用</button></div>
            <button className="clear-background" type="button" onClick={() => { applyBackground(""); setBackground(""); }}>清除背景</button>
          </form>
          <div className="theme-customization">
            <label htmlFor="theme-accent">自定义强调色</label><input id="theme-accent" type="color" value={accent} onChange={(event) => { setAccent(event.target.value); applyAccent(event.target.value); }} />
            <label htmlFor="theme-strength">背景图片强度</label><select id="theme-strength" value={strength} onChange={(event) => { const value = event.target.value as BackgroundStrength; setStrength(value); applyStrength(value); }}><option value="soft">柔和</option><option value="balanced">平衡</option><option value="vivid">鲜明</option></select>
            <button type="button" onClick={() => { applyAccent(""); applyStrength(""); applyBackground(""); setBackground(""); setAccent(getComputedStyle(document.documentElement).getPropertyValue("--accent").trim()); setStrength("balanced"); }}>恢复主题默认外观</button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
