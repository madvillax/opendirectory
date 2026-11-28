/** Only same-site paths: "/me" yes, "//evil.example" or "https://…" no (open-redirect guard). */
export function safeRedirect(value: unknown, fallback = "/"): string {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\")
    ? value
    : fallback;
}
