import { PLATFORM_LABELS, type Platform } from "@/lib/types";

const ORDER: Platform[] = ["macos", "windows", "linux", "android", "ios", "web"];

/** Inline, low-key platform list for rows: "Mac, Windows, Linux". */
export function PlatformLine({ platforms }: { platforms: Platform[] }) {
  const sorted = ORDER.filter((p) => platforms.includes(p));
  return (
    <span className="truncate">
      <span className="sr-only">Runs on </span>
      {sorted.map((p) => PLATFORM_LABELS[p]).join(", ")}
    </span>
  );
}

export function PlatformChips({ platforms }: { platforms: Platform[] }) {
  const sorted = ORDER.filter((p) => platforms.includes(p));
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Runs on">
      {sorted.map((p) => (
        <li key={p} className="rounded-full bg-surface px-3 py-1 text-[0.82rem] text-muted">
          {PLATFORM_LABELS[p]}
        </li>
      ))}
    </ul>
  );
}
