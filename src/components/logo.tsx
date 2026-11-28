/**
 * The opendirectory mascot: a little "o" in a baseball cap, waving.
 * Black and white with a sticker edge, so it reads on light and dark pages.
 * Served as a static file so every instance shares one cached image.
 */
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a small static SVG; next/image adds nothing here
    <img src="/logo.svg" alt="" width={size} height={size} className="shrink-0" style={{ width: size, height: size }} />
  );
}

export function Logo({ size = "md" }: { size?: "sm" | "md" }) {
  return (
    <span className="flex items-center gap-2">
      <LogoMark size={size === "sm" ? 30 : 36} />
      <span className={`tracking-[-0.01em] ${size === "sm" ? "text-[0.95rem]" : "text-[1.05rem]"}`}>opendirectory</span>
    </span>
  );
}
