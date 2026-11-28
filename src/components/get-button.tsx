import { Link } from "./link";

/** The App Store "Get" pill: soft grey with blue text. Leads to the install section. */
export function GetButton({ slug, label = "Get" }: { slug: string; label?: string }) {
  return (
    <Link
      href={`/apps/${slug}#install`}
      className="shrink-0 rounded-full bg-surface px-4 py-1 text-[0.85rem] font-medium text-blue-ink transition-colors hover:bg-surface-2"
    >
      {label}
    </Link>
  );
}
