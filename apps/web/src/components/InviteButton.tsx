"use client";

import { useState } from "react";

export default function InviteButton() {
  const [status, setStatus] = useState("");

  async function shareProject() {
    setStatus("");
    const url = window.location.origin;
    const shareData = {
      title: "TranslatoX",
      text: "Explore TranslatoX, an early-stage phrase translator for English, Norwegian, and Finnish.",
      url,
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
        setStatus("The share sheet was opened.");
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
        setStatus("The share sheet could not be opened. You can copy the project link instead.");
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setStatus("Project link copied to the clipboard.");
    } catch {
      setStatus(`Copy this project link: ${url}`);
    }
  }

  return (
    <div className="invite-action">
      <button type="button" className="button button-blue" onClick={() => void shareProject()}>
        Invite someone to explore <span aria-hidden="true">↗</span>
      </button>
      {status && <p role="status">{status}</p>}
      <small>No invitations or referral points are tracked.</small>
    </div>
  );
}
