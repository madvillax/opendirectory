"use client";

import { useState } from "react";

// Theme-aware monogram tiles (CSS variables flip with light/dark).
const TONES = [
  { bg: "#0095ff", fg: "#ffffff" },
  { bg: "var(--blue-soft)", fg: "var(--blue-ink)" },
  { bg: "var(--surface)", fg: "var(--ink)" },
  { bg: "var(--paper)", fg: "var(--ink)" },
];

function toneFor(slug: string) {
  let h = 0;
  for (const ch of slug) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return TONES[h % TONES.length];
}

interface Props {
  name: string;
  slug: string;
  iconOwner: string | null;
  size?: number;
}

/**
 * Shows the project's logo when its GitHub organisation avatar is the logo;
 * otherwise (or if the image fails) a quiet monogram tile.
 */
export function AppIcon({ name, slug, iconOwner, size = 56 }: Props) {
  const [failed, setFailed] = useState(false);
  const tone = toneFor(slug);
  const common = "squircle shrink-0 overflow-hidden ring-1 ring-line";

  if (iconOwner && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- remote avatars, sized in CSS
      <img
        src={`https://github.com/${iconOwner}.png?size=${Math.min(size * 2, 256)}`}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className={`${common} bg-white object-cover`}
        style={{ width: size, height: size }}
      />
    );
  }

  const letters = name
    .replace(/[^A-Za-z0-9 ]/g, "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <span
      aria-hidden="true"
      className={`${common} font-display flex items-center justify-center`}
      style={{ width: size, height: size, background: tone.bg, color: tone.fg, fontSize: size * 0.4 }}
    >
      {letters || name[0]}
    </span>
  );
}
