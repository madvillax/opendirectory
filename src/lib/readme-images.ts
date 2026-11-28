/**
 * Finds the most likely app screenshot in a README.
 *
 * READMEs mix screenshots with badges, logos, sponsor buttons and store
 * badges. We collect every image in document order, drop the decorative
 * ones, prefer files whose name says "screenshot"/"preview"/"demo", and
 * resolve relative paths against the repository.
 */

const MARKDOWN_IMAGE = /!\[([^\]]*)\]\(\s*<?([^)\s>]+)>?(?:\s+["'][^"']*["'])?\s*\)/g;
const HTML_IMAGE = /<img\b[^>]*>/gi;
const HTML_ATTR = (tag: string, name: string) =>
  tag.match(new RegExp(`\\b${name}\\s*=\\s*["']([^"']*)["']`, "i"))?.[1] ?? "";

/** Alt text that marks an image as branding or chrome rather than the app itself. */
const DECORATIVE_ALT = /\b(logo|icon|badge|banner logo|wordmark|sponsor|donate|download|get it on|available on)\b/i;

/** Decorative images: badges, logos, sponsorship and store buttons, charts, vectors. */
const DECORATIVE =
  /(badge|shields\.io|badgen|travis-ci|codecov|circleci|\/workflows\/|\/actions\/|logo|icon|favicon|sponsor|donate|patreon|ko-fi|buymeacoffee|opencollective|liberapay|star-history|starchart|contrib\.rocks|repobeats|contributors|avatar|emoji|flathub|f-droid|fdroid|get-it-on|google-play|play\.google|app-?store|microsoft-store|snapcraft|download|button|weblate|crowdin|translat|hosted\.weblate|exodus|blacksmith|rocketship|powered-?by|built-?with|sponsored|partner|\.svg(\?|#|$))/i;

const RASTER = /\.(png|jpe?g|webp|gif|avif)(\?|#|$)/i;
const ATTACHMENT = /(github\.com\/user-attachments\/assets\/|user-images\.githubusercontent\.com\/|private-user-images\.githubusercontent\.com\/)/i;
const PREFERRED = /(screen|shot|preview|demo|showcase|overview|interface|ui[-_.]|mockup)/i;

/** Turns a README image reference into an absolute, directly loadable URL. */
export function resolveImageUrl(src: string, repo: string): string | null {
  const url = src.trim().replace(/&amp;/g, "&");
  if (!url || url.startsWith("data:") || url.startsWith("#")) return null;

  if (/^https?:\/\//i.test(url)) {
    // github.com/owner/repo/blob/<ref>/path -> raw file
    const blob = url.match(/^https?:\/\/github\.com\/([^/]+)\/([^/]+)\/(?:blob|raw)\/([^?#]+)/i);
    if (blob) return `https://raw.githubusercontent.com/${blob[1]}/${blob[2]}/${blob[3]}`;
    return url;
  }
  if (url.startsWith("//")) return `https:${url}`;

  // Relative to the repository root (README lives at the root).
  const path = url.replace(/^\.?\//, "");
  return `https://raw.githubusercontent.com/${repo}/HEAD/${path}`;
}

export interface ReadmeImage {
  url: string;
  alt: string;
}

export function findImages(readme: string, repo: string): ReadmeImage[] {
  const found: { index: number; src: string; alt: string }[] = [];
  for (const m of readme.matchAll(MARKDOWN_IMAGE)) found.push({ index: m.index ?? 0, alt: m[1], src: m[2] });
  for (const m of readme.matchAll(HTML_IMAGE)) {
    const src = HTML_ATTR(m[0], "src");
    if (src) found.push({ index: m.index ?? 0, alt: HTML_ATTR(m[0], "alt"), src });
  }
  found.sort((a, b) => a.index - b.index);

  const seen = new Set<string>();
  const out: ReadmeImage[] = [];
  for (const { src, alt } of found) {
    const url = resolveImageUrl(src, repo);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    out.push({ url, alt: alt.trim() });
  }
  return out;
}

export function pickScreenshot(readme: string, repo: string): string | null {
  const candidates = findImages(readme, repo).filter(
    ({ url, alt }) => !DECORATIVE.test(url) && !DECORATIVE_ALT.test(alt) && (RASTER.test(url) || ATTACHMENT.test(url)),
  );
  if (candidates.length === 0) return null;
  // A clearly named screenshot near the top wins (by file name or alt text); otherwise the first real image.
  const preferred = candidates.slice(0, 8).find(({ url, alt }) => PREFERRED.test(url) || PREFERRED.test(alt));
  return (preferred ?? candidates[0]).url;
}
