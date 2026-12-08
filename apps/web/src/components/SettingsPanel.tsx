"use client";

import { useState } from "react";
import DeviceCompatibilityCheck from "@/components/DeviceCompatibilityCheck";
import InviteButton from "@/components/InviteButton";
import { ModuleVisibilitySettings } from "@/components/ModuleVisibilityProvider";
import { ThemePicker } from "@/components/ThemeProvider";

export default function SettingsPanel() {
  const [theme, setTheme] = useState("northern");
  return (
    <div className="settings-panels">
      <section className="settings-section" aria-labelledby="site-preferences-title">
        <h2 id="site-preferences-title">Your site preferences.</h2>
        <p>Choose the color system and destinations that suit this browser. You can still open any page directly.</p>
        <div className="settings-theme"><ThemePicker onChange={setTheme} /></div>
        <p className="settings-current-theme" aria-live="polite">Current theme: {theme === "northern" ? "Northern Signal" : theme === "aurora" ? "Aurora" : "Berry"}</p>
        <ModuleVisibilitySettings />
      </section>
      <DeviceCompatibilityCheck />
      <section className="settings-section invite-section" aria-labelledby="invite-title">
        <h2 id="invite-title">Share the project.</h2>
        <p>Invite a friend with your browser’s share sheet or copy link. No contacts or referral activity are collected.</p>
        <InviteButton />
      </section>
    </div>
  );
}
