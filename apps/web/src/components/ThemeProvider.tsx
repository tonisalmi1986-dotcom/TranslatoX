"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type ThemeId = "northern" | "aurora" | "berry";

type ThemeContextValue = {
  theme: ThemeId;
  setTheme: (theme: ThemeId) => void;
  storageWarning: string;
};

const THEME_KEY = "translatox-theme-v1";
const ThemeContext = createContext<ThemeContextValue | null>(null);

function isTheme(value: string): value is ThemeId {
  return value === "northern" || value === "aurora" || value === "berry";
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ThemeId>("northern");
  const [ready, setReady] = useState(false);
  const [storageWarning, setStorageWarning] = useState("");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(THEME_KEY);
      if (saved && isTheme(saved)) setTheme(saved);
    } catch {
      setStorageWarning("This browser blocks saved preferences; the selected theme will last for this visit.");
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch {
      setStorageWarning("This browser blocks saved preferences; the selected theme will last for this visit.");
    }
  }, [ready, theme]);

  return <ThemeContext.Provider value={{ theme, setTheme, storageWarning }}>{children}</ThemeContext.Provider>;
}

function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("ThemePicker must be rendered inside ThemeProvider.");
  return context;
}

export function ThemePicker({ onChange }: { onChange?: (theme: ThemeId) => void } = {}) {
  const { theme, setTheme, storageWarning } = useTheme();
  function chooseTheme(value: string) {
    if (!isTheme(value)) return;
    setTheme(value);
    onChange?.(value);
  }
  return (
    <>
      <label className="theme-picker">
        <span>Color theme</span>
        <select value={theme} onChange={(event) => chooseTheme(event.target.value)}>
          <option value="northern">Northern Signal</option>
          <option value="aurora">Aurora</option>
          <option value="berry">Berry</option>
        </select>
      </label>
      {storageWarning && <p className="theme-storage-note" role="status">{storageWarning}</p>}
    </>
  );
}
