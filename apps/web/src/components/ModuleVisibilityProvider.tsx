"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export const APP_MODULES = [
  { id: "listen", label: "Live conversation", description: "Show the foreground transcript in site navigation." },
  { id: "discussion", label: "Language discussions", description: "Show the community boards in site navigation." },
  { id: "stats", label: "Project statistics", description: "Show verified project counts in site navigation." },
  { id: "resources", label: "Resources and Android setup", description: "Show the download and setup guide in site navigation." },
] as const;

export type ModuleId = (typeof APP_MODULES)[number]["id"];
type ModuleVisibility = Record<ModuleId, boolean>;

const STORAGE_KEY = "translatox-modules-v1";
const DEFAULT_VISIBILITY: ModuleVisibility = {
  listen: true,
  discussion: true,
  stats: true,
  resources: true,
};

type ModuleContextValue = {
  visibility: ModuleVisibility;
  setVisible: (id: ModuleId, visible: boolean) => void;
  storageWarning: string;
};

const ModuleContext = createContext<ModuleContextValue | null>(null);

function isModuleId(value: string): value is ModuleId {
  return APP_MODULES.some((module) => module.id === value);
}

function parseVisibility(value: string | null): ModuleVisibility {
  if (!value) return DEFAULT_VISIBILITY;
  try {
    const parsed: unknown = JSON.parse(value);
    if (!parsed || typeof parsed !== "object") return DEFAULT_VISIBILITY;
    const visibility = { ...DEFAULT_VISIBILITY };
    for (const [key, visible] of Object.entries(parsed)) {
      if (isModuleId(key) && typeof visible === "boolean") visibility[key] = visible;
    }
    return visibility;
  } catch {
    return DEFAULT_VISIBILITY;
  }
}

export function ModuleVisibilityProvider({ children }: { children: ReactNode }) {
  const [visibility, setVisibility] = useState(DEFAULT_VISIBILITY);
  const [ready, setReady] = useState(false);
  const [storageWarning, setStorageWarning] = useState("");

  useEffect(() => {
    try {
      setVisibility(parseVisibility(window.localStorage.getItem(STORAGE_KEY)));
    } catch {
      setStorageWarning("This browser blocks saved preferences; module visibility will last for this visit.");
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(visibility));
    } catch {
      setStorageWarning("This browser blocks saved preferences; module visibility will last for this visit.");
    }
  }, [ready, visibility]);

  function setVisible(id: ModuleId, visible: boolean) {
    setVisibility((current) => ({ ...current, [id]: visible }));
  }

  return <ModuleContext.Provider value={{ visibility, setVisible, storageWarning }}>{children}</ModuleContext.Provider>;
}

export function useModuleVisibility() {
  const context = useContext(ModuleContext);
  if (!context) throw new Error("Module visibility controls must be inside ModuleVisibilityProvider.");
  return context;
}

export function ModuleVisibilitySettings() {
  const { visibility, setVisible, storageWarning } = useModuleVisibility();
  return (
    <fieldset className="module-settings">
      <legend>Show these destinations in the menu</legend>
      <p>These preferences stay in this browser only. They do not disable features or remove content.</p>
      {APP_MODULES.map((module) => (
        <label className="module-setting" key={module.id}>
          <input type="checkbox" checked={visibility[module.id]} onChange={(event) => setVisible(module.id, event.target.checked)} />
          <span><strong>{module.label}</strong><small>{module.description}</small></span>
        </label>
      ))}
      {storageWarning && <p className="theme-storage-note" role="status">{storageWarning}</p>}
    </fieldset>
  );
}
