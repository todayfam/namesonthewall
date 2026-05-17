"use client";

import { useEffect, useRef } from "react";

// Background flag video, slowed to ~1/6 of source speed so the wave reads
// as ambient texture rather than active flapping. Slowdown has to happen
// in JS (HTMLVideoElement.playbackRate is a runtime property, not an HTML
// attribute), which is why this is a client component.
const PLAYBACK_RATE = 1 / 6;

export function BackgroundVideo() {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.playbackRate = PLAYBACK_RATE;
    // Re-apply on metadata load — some browsers reset playbackRate when
    // the source finishes loading.
    const onLoad = () => {
      v.playbackRate = PLAYBACK_RATE;
    };
    v.addEventListener("loadedmetadata", onLoad);
    return () => v.removeEventListener("loadedmetadata", onLoad);
  }, []);

  return (
    <video
      ref={ref}
      className="flag-bg"
      autoPlay
      muted
      loop
      playsInline
      poster="/flag-bg-poster.jpg"
      aria-hidden="true"
    >
      <source src="/flag-bg.mp4" type="video/mp4" />
    </video>
  );
}
