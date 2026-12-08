"use client";

import { useEffect, useRef, useState } from "react";

type DeviceSummary = {
  kind: "audioinput" | "audiooutput";
  label: string;
};

type DeviceReadState = "idle" | "loading" | "ready" | "unavailable" | "failed";

export default function AudioRouteDialog({
  recording,
  speaking,
}: {
  recording: boolean;
  speaking: boolean;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [devices, setDevices] = useState<DeviceSummary[]>([]);
  const [readState, setReadState] = useState<DeviceReadState>("idle");

  async function inspectDevices() {
    const mediaDevices = navigator.mediaDevices;
    if (!mediaDevices?.enumerateDevices) {
      setDevices([]);
      setReadState("unavailable");
      return;
    }

    setReadState("loading");
    try {
      const available = await mediaDevices.enumerateDevices();
      setDevices(available
        .filter((device) => device.kind === "audioinput" || device.kind === "audiooutput")
        .map((device) => ({
          kind: device.kind as DeviceSummary["kind"],
          label: device.label.trim(),
        })));
      setReadState("ready");
    } catch {
      setDevices([]);
      setReadState("failed");
    }
  }

  useEffect(() => {
    if (open) void inspectDevices();
  }, [open]);

  function showDetails() {
    dialogRef.current?.showModal();
    setOpen(true);
  }

  function closeDetails() {
    dialogRef.current?.close();
    setOpen(false);
  }

  const inputs = devices.filter((device) => device.kind === "audioinput");
  const outputs = devices.filter((device) => device.kind === "audiooutput");

  return (
    <>
      <div className="audio-route-controls" aria-label="Audio device details">
        <button
          type="button"
          className={`audio-device-button${recording ? " audio-device-active" : ""}`}
          aria-pressed={recording}
          aria-label={`Microphone details${recording ? ", listening active" : ""}`}
          onClick={showDetails}
        >
          <span className="audio-device-icon" aria-hidden="true">◉</span>
          <span>Microphone</span>
          <span className="audio-device-state">{recording ? "Active" : "Details"}</span>
        </button>
        <button
          type="button"
          className={`audio-device-button${speaking ? " audio-device-active" : ""}`}
          aria-pressed={speaking}
          aria-label={`Speaker output details${speaking ? ", playback active" : ""}`}
          onClick={showDetails}
        >
          <span className="audio-device-icon" aria-hidden="true">)))</span>
          <span>Speaker</span>
          <span className="audio-device-state">{speaking ? "Active" : "Details"}</span>
        </button>
      </div>
      <dialog
        className="audio-device-dialog"
        ref={dialogRef}
        aria-labelledby="audio-device-title"
        onClose={() => setOpen(false)}
        onClick={(event) => {
          if (event.target === dialogRef.current) closeDetails();
        }}
      >
        <div className="audio-device-dialog-inner">
          <div className="drawer-heading">
            <h2 id="audio-device-title">Audio devices and routing</h2>
            <button type="button" className="drawer-close" onClick={closeDetails} aria-label="Close audio details">×</button>
          </div>
          <p className="audio-device-explainer">Device discovery is informational only. Browser speech recognition and speech playback use the route selected by your browser and operating system; TranslatoX cannot select a specific microphone or speaker here.</p>
          {readState === "loading" && <p className="audio-device-empty" role="status">Checking audio devices…</p>}
          {readState === "unavailable" && <p className="audio-device-empty" role="status">Audio device details are unavailable in this browser.</p>}
          {readState === "failed" && <p className="audio-device-empty" role="alert">The browser could not read available audio device details.</p>}
          {readState === "ready" && (
            <div className="audio-device-groups">
              <DeviceGroup title="Microphone inputs" devices={inputs} kind="Microphone" />
              <DeviceGroup title="Speaker outputs" devices={outputs} kind="Speaker" />
            </div>
          )}
          <div className="audio-route-notes">
            <p><strong>Current input:</strong> {recording ? "Speech recognition is active." : "Not listening."} The selected microphone cannot be identified through this speech-recognition API.</p>
            <p><strong>Current output:</strong> {speaking ? "Translation playback is active." : "Not speaking."} The active Bluetooth, wired, or built-in route is controlled by your device.</p>
            <p><strong>Volume:</strong> Use your device’s system controls. TranslatoX does not boost audio beyond system or hearing-safety limits.</p>
          </div>
          {readState === "ready" && (
            <button className="audio-device-refresh" type="button" onClick={() => void inspectDevices()}>Refresh device list</button>
          )}
        </div>
      </dialog>
    </>
  );
}

function DeviceGroup({
  title,
  devices,
  kind,
}: {
  title: string;
  devices: DeviceSummary[];
  kind: "Microphone" | "Speaker";
}) {
  return (
    <section className="audio-device-group" aria-label={title}>
      <h3>{title}</h3>
      {devices.length === 0 ? (
        <p className="audio-device-empty">No {kind.toLowerCase()} devices reported by this browser.</p>
      ) : (
        <ul>
          {devices.map((device, index) => (
            <li key={`${device.kind}-${index}`}>
              <strong>{device.label || `${kind} ${index + 1} — label unavailable`}</strong>
              <span>Device name: {device.label ? "reported by browser" : "unavailable"}</span>
              <span>Selectable in TranslatoX: no</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
