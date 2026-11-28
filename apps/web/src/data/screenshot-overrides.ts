/**
 * Editorial screenshot overrides, applied by `bun run sync`.
 *
 * The README picker gets most apps right; use this when it doesn't.
 * A URL forces that image; `null` means "no screenshot, show the icon tile".
 */
export const SCREENSHOT_OVERRIDES: Record<string, string | null> = {
  // The README's images are privacy-audit reports, not the app.
  "organic-maps": null,
  // The README only contains the logo.
  calibre: null,
  // The first README image is the wordmark; use the product shot further down.
  penpot: "https://github.com/user-attachments/assets/cce75ad6-f783-473f-8803-da9eb8255fef",
};
