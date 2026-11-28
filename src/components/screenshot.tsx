"use client";

import { useState, type ReactNode } from "react";

/**
 * An app screenshot in a box whose proportions are known before the image
 * loads, so the masonry never reflows. README images live on many hosts and
 * sometimes vanish; a failed load swaps in the fallback tile.
 */
export function Screenshot({
  src,
  fallback,
  ratio = 16 / 10,
  fit = "cover",
}: {
  src: string | null;
  fallback: ReactNode;
  ratio?: number;
  fit?: "cover" | "contain";
}) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return <>{fallback}</>;
  return (
    <div className="w-full" style={{ aspectRatio: ratio }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- remote README images on arbitrary hosts */}
      <img
        src={src}
        alt=""
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`size-full ${fit === "contain" ? "object-contain p-4" : "object-cover object-top"}`}
      />
    </div>
  );
}
