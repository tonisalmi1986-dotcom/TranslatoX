"use client";

import { useRef } from "react";
import { ThemePicker } from "./ThemeProvider";
import { useModuleVisibility } from "./ModuleVisibilityProvider";

export default function NavigationDrawer() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { visibility } = useModuleVisibility();

  function close() {
    dialogRef.current?.close();
  }

  return (
    <>
      <button
        className="menu-toggle"
        type="button"
        aria-haspopup="dialog"
        aria-label="Open site menu"
        onClick={() => dialogRef.current?.showModal()}
      >
        <span aria-hidden="true">☰</span>
        <span className="menu-toggle-label">Menu</span>
      </button>
      <dialog className="navigation-drawer" ref={dialogRef} aria-labelledby="drawer-title" onClick={(event) => {
        if (event.target === dialogRef.current) close();
      }}>
        <div className="drawer-inner">
          <div className="drawer-heading">
            <h2 id="drawer-title">TranslatoX</h2>
            <button type="button" className="drawer-close" onClick={close} aria-label="Close site menu">×</button>
          </div>
          <nav className="drawer-links" aria-label="Site menu">
            <a href="/translate" onClick={close}>Phrase translator <span aria-hidden="true">↗</span></a>
            {visibility.listen && <a href="/listen" onClick={close}>Live conversation <span aria-hidden="true">↗</span></a>}
            <a href="/#open-roles" onClick={close}>Open contributor roles <span aria-hidden="true">↘</span></a>
            {visibility.discussion && <a href="/discussion" onClick={close}>Language discussions <span aria-hidden="true">↗</span></a>}
            {visibility.stats && <a href="/stats" onClick={close}>Project statistics <span aria-hidden="true">↗</span></a>}
            {visibility.resources && <a href="/resources" onClick={close}>Resources and downloads <span aria-hidden="true">↗</span></a>}
            <a href="/history" onClick={close}>Version history <span aria-hidden="true">↗</span></a>
            <a href="/settings" onClick={close}>Settings and compatibility <span aria-hidden="true">↗</span></a>
            <a href="/account" onClick={close}>Account and preferences <span aria-hidden="true">↗</span></a>
          </nav>
          <ThemePicker />
          <a className="drawer-privacy" href="/privacy" onClick={close}>Privacy and data use</a>
        </div>
      </dialog>
    </>
  );
}
