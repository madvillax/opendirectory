/**
 * Page <head> tags, replacing Next.js's `metadata` export and its
 * "%s · opendirectory" title template.
 */
export const SITE_NAME = "opendirectory";

/**
 * Public origin for share previews. Crawlers need absolute URLs for og:image
 * and og:video, and head() also runs in the browser where SITE_URL (a Worker
 * var) isn't readable, so this mirrors wrangler.jsonc's SITE_URL.
 */
export const SITE_ORIGIN = "https://opendirectory.superplexer.com";

const OG_IMAGE = `${SITE_ORIGIN}/og/opendirectory-og.png`;
const OG_VIDEO = `${SITE_ORIGIN}/og/opendirectory-launch.mp4`;
const OG_PLAYER = `${SITE_ORIGIN}/embed/launch`;
const OG_ALT = "opendirectory: open-source apps, checked for you.";

/**
 * Default share card: a 1200×630 image plus the 26-second launch film.
 * Discord and Telegram play og:video inline. X (and Slack, for domains it
 * trusts) play the film through the twitter:player card, which iframes
 * /embed/launch. Everywhere else shows the image.
 */
export function shareMedia() {
  return [
    { property: "og:image", content: OG_IMAGE },
    { property: "og:image:secure_url", content: OG_IMAGE },
    { property: "og:image:type", content: "image/png" },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { property: "og:image:alt", content: OG_ALT },
    { property: "og:video", content: OG_VIDEO },
    { property: "og:video:secure_url", content: OG_VIDEO },
    { property: "og:video:type", content: "video/mp4" },
    { property: "og:video:width", content: "1280" },
    { property: "og:video:height", content: "720" },
    { name: "twitter:card", content: "player" },
    { name: "twitter:player", content: OG_PLAYER },
    { name: "twitter:player:width", content: "1280" },
    { name: "twitter:player:height", content: "720" },
    { name: "twitter:player:stream", content: OG_VIDEO },
    { name: "twitter:player:stream:content_type", content: "video/mp4" },
    { name: "twitter:image", content: OG_IMAGE },
    { name: "twitter:image:alt", content: OG_ALT },
  ];
}

export function seo({ title, description, noindex }: { title?: string; description?: string; noindex?: boolean }) {
  const fullTitle = title ? `${title} · ${SITE_NAME}` : SITE_NAME;
  return [
    { title: fullTitle },
    ...(description ? [{ name: "description", content: description }, { property: "og:description", content: description }] : []),
    { property: "og:title", content: title ?? SITE_NAME },
    ...(noindex ? [{ name: "robots", content: "noindex" }] : []),
  ];
}
