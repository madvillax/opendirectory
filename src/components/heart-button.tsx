import { Heart } from "lucide-react";
import { useViewer } from "./viewer";

/**
 * One-tap favourite. Outline when off; a filled pink heart (with a small pop)
 * when on. Signed-out visitors are taken to sign in first.
 */
export function HeartButton({
  slug,
  name,
  size = 18,
  className = "",
  variant = "plain",
}: {
  slug: string;
  name: string;
  size?: number;
  className?: string;
  /** "overlay" sits on screenshots: a dark glass circle like the tile's arrow. */
  variant?: "plain" | "overlay";
}) {
  const { favorites, toggleFavorite, viewer } = useViewer();
  const on = favorites.has(slug);
  const label = on ? `Remove ${name} from favourites` : `Add ${name} to favourites`;
  const look =
    variant === "overlay"
      ? `bg-black/45 backdrop-blur hover:bg-black/70 ${on ? "text-pink" : "text-white"}`
      : `hover:bg-hover ${on ? "text-pink" : "text-muted hover:text-ink"}`;
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label}
      title={viewer ? label : "Sign in to save favourites"}
      onClick={(e) => {
        // Hearts sit on top of links (cards, rows); don't follow them.
        e.preventDefault();
        e.stopPropagation();
        toggleFavorite(slug);
      }}
      className={`flex size-9 shrink-0 items-center justify-center rounded-full transition-colors ${look} ${className}`}
    >
      <Heart
        key={on ? "on" : "off"}
        size={size}
        strokeWidth={1.8}
        fill={on ? "currentColor" : "none"}
        className={on ? "heart-pop" : undefined}
        aria-hidden="true"
      />
    </button>
  );
}
