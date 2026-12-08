"use client";

import { useState } from "react";

type Check = { label: string; result: string };

export default function DeviceCompatibilityCheck() {
  const [checks, setChecks] = useState<Check[] | null>(null);
  const [checkedAt, setCheckedAt] = useState("");
  const [checking, setChecking] = useState(false);

  async function checkDevice() {
    setChecking(true);
    const speechWindow = window as Window & { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
    const devices = navigator.mediaDevices;
    const microphoneCaptureAvailable = typeof Reflect.get(devices ?? {}, "getUserMedia") === "function";
    const shareAvailable = typeof Reflect.get(navigator, "share") === "function";
    const clipboardAvailable = typeof Reflect.get(navigator.clipboard ?? {}, "writeText") === "function";
    let inputs: MediaDeviceInfo[] = [];
    let outputs: MediaDeviceInfo[] = [];
    let deviceResult = "Device inventory API unavailable.";
    if (devices?.enumerateDevices) {
      try {
        const reported = await devices.enumerateDevices();
        inputs = reported.filter((item) => item.kind === "audioinput");
        outputs = reported.filter((item) => item.kind === "audiooutput");
        deviceResult = `${inputs.length} microphone input(s), ${outputs.length} output(s) reported. The operating system chooses the active route.`;
      } catch {
        deviceResult = "This browser could not list audio device types.";
      }
    }

    let permissionResult = "Microphone permission state is not exposed.";
    if (navigator.permissions?.query) {
      try {
        const permission = await navigator.permissions.query({ name: "microphone" as PermissionName });
        permissionResult = `Microphone permission: ${permission.state}. This check did not request access.`;
      } catch {
        permissionResult = "Microphone permission state is unavailable in this browser.";
      }
    }

    const voiceList = "speechSynthesis" in window ? window.speechSynthesis.getVoices() : [];
    const voiceResult = !("speechSynthesis" in window)
      ? "Text-to-speech API unavailable."
      : voiceList.length
        ? `${voiceList.length} system voice(s) currently reported.`
        : "Text-to-speech API available; system voice list is currently empty.";

    setChecks([
      {
        label: "Speech recognition",
        result: speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition
          ? "Browser speech-recognition API reported."
          : "Browser speech-recognition API unavailable; typed phrases still work.",
      },
      { label: "Text-to-speech", result: voiceResult },
      {
        label: "Microphone",
        result: microphoneCaptureAvailable
          ? `Media capture API reported${window.isSecureContext ? " in a secure context" : "; microphone access requires HTTPS or localhost"}.`
          : "Microphone capture API unavailable.",
      },
      { label: "Audio devices", result: deviceResult },
      { label: "Permission", result: permissionResult },
      {
        label: "Share",
        result: shareAvailable
          ? "System share sheet available."
          : clipboardAvailable
            ? "Share sheet unavailable; clipboard copy is available."
            : "System share sheet and clipboard API unavailable.",
      },
    ]);
    setCheckedAt(new Date().toLocaleTimeString());
    setChecking(false);
  }

  return (
    <section className="compatibility-panel" aria-labelledby="compatibility-title">
      <div className="compatibility-heading">
        <h2 id="compatibility-title">Check this browser.</h2>
        <p>Reports only browser APIs and device counts actually exposed here. It does not activate your microphone or start a recording.</p>
        <button type="button" className="button button-blue" onClick={() => void checkDevice()} disabled={checking}>
          {checking ? "Checking…" : "Check device compatibility"}
        </button>
      </div>
      {checks ? (
        <dl className="compatibility-results" aria-live="polite">
          {checks.map((check) => (
            <div key={check.label}><dt>{check.label}</dt><dd>{check.result}</dd></div>
          ))}
          <div className="compatibility-checked"><dt>Checked locally</dt><dd>{checkedAt}</dd></div>
        </dl>
      ) : <p className="compatibility-empty">No device scan has run. Choose Check to inspect the available browser APIs.</p>}
    </section>
  );
}
