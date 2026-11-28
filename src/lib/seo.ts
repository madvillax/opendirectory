/**
 * Page <head> tags, replacing Next.js's `metadata` export and its
 * "%s · opendirectory" title template.
 */
export const SITE_NAME = "opendirectory";

export function seo({ title, description, noindex }: { title?: string; description?: string; noindex?: boolean }) {
  const fullTitle = title ? `${title} · ${SITE_NAME}` : SITE_NAME;
  return [
    { title: fullTitle },
    ...(description ? [{ name: "description", content: description }, { property: "og:description", content: description }] : []),
    { property: "og:title", content: title ?? SITE_NAME },
    ...(noindex ? [{ name: "robots", content: "noindex" }] : []),
  ];
}
