"use client";

import { useCallback, useEffect, useState } from "react";
import { BERGEN_PHOTOS } from "@/lib/bergen-photo-manifest";

export default function BergenStory() {
  const [photoIndex, setPhotoIndex] = useState(0);
  const [photoUnavailable, setPhotoUnavailable] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const photo = BERGEN_PHOTOS[photoIndex];

  const showNextPhoto = useCallback(() => {
    setPhotoUnavailable(false);
    setPhotoIndex((current) => (current + 1) % BERGEN_PHOTOS.length);
  }, []);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(preference.matches);
    setAutoRotate(!preference.matches);

    function updateMotionPreference(event: MediaQueryListEvent) {
      setReducedMotion(event.matches);
      if (event.matches) setAutoRotate(false);
    }

    preference.addEventListener("change", updateMotionPreference);
    return () => preference.removeEventListener("change", updateMotionPreference);
  }, []);

  useEffect(() => {
    if (!autoRotate || photoUnavailable || BERGEN_PHOTOS.length < 2) return;
    const timer = window.setInterval(showNextPhoto, 8_000);
    return () => window.clearInterval(timer);
  }, [autoRotate, photoUnavailable, showNextPhoto]);

  return (
    <section className="bergen-story page-width" aria-labelledby="bergen-story-title">
      <div className="bergen-story-copy">
        <h2 id="bergen-story-title">A small phrase<br />can make <span>room.</span></h2>
        <p>TranslatoX began with one practical hope: make everyday words easier to carry between people. It is still an early web-and-Android project, built around English, Norwegian, and Finnish—not a finished language library or a promise to understand every conversation.</p>
        <p>The Bergen photographs are a reminder of how much meaning lives in the places we share. The example phrases on this page are illustrations, not real user conversations.</p>
        <a className="text-link" href="/#open-roles">Help write what comes next <span aria-hidden="true">↘</span></a>
      </div>
      <figure className="bergen-photo">
        {photoUnavailable ? (
          <div className="bergen-photo-unavailable" role="status">
            <strong>The photograph could not be loaded.</strong>
            <a href={photo.filePage} target="_blank" rel="noreferrer">View {photo.title} on Wikimedia Commons ↗</a>
          </div>
        ) : (
          <img
            src={photo.src}
            alt={photo.alt}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setPhotoUnavailable(true)}
          />
        )}
        <figcaption>
          <span>
            <strong>{photo.title} · {photo.artist}</strong>
            <span>Wikimedia Commons · <a href={photo.licenseUrl} target="_blank" rel="noreferrer">{photo.license}</a> · {photo.adaptation}</span>
          </span>
          <a href={photo.filePage} target="_blank" rel="noreferrer" aria-label={`Source details for ${photo.title}`}>Source ↗</a>
        </figcaption>
        <div className="bergen-photo-controls" role="group" aria-label="Bergen photographs">
          <button type="button" className="bergen-photo-next" onClick={showNextPhoto}>
            See another view <span aria-hidden="true">↗</span>
          </button>
          <button
            type="button"
            className="bergen-photo-next"
            aria-pressed={autoRotate}
            onClick={() => setAutoRotate((current) => !current)}
          >
            {autoRotate ? "Pause photo rotation" : "Resume photo rotation"}
          </button>
        </div>
        <p className="bergen-photo-status">
          {photoUnavailable
            ? "Rotation paused because this photograph is unavailable."
            : autoRotate
              ? "Changes every 8 seconds."
              : reducedMotion
                ? "Rotation paused for your reduced-motion setting."
                : "Photo rotation is paused."}
        </p>
      </figure>
    </section>
  );
}
