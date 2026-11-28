import { Link } from "./link";
import type { CatalogApp } from "@/lib/catalog-types";
import { AppIcon } from "./app-icon";
import { GetButton } from "./get-button";
import { HeartButton } from "./heart-button";
import { HealthBadge } from "./health";
import { PlatformLine } from "./platform-chips";

/** A Mac-App-Store-style listing row: icon, name, one line, and a Get pill. */
export function AppRow({ app, note, compact = false }: { app: CatalogApp; note?: string; compact?: boolean }) {
  return (
    <li className="group/row flex items-start gap-4 pt-3.5">
      <Link href={`/apps/${app.slug}`} className="shrink-0" tabIndex={-1} aria-hidden="true">
        <AppIcon name={app.name} slug={app.slug} iconOwner={app.iconOwner} size={compact ? 48 : 56} />
      </Link>
      {/* The divider starts after the icon, as in the App Store. */}
      <div className="flex min-w-0 flex-1 items-center gap-4 border-b border-line pb-3.5 group-last/row:border-b-0">
        <div className="min-w-0 flex-1">
          <Link href={`/apps/${app.slug}`} className="block truncate text-[0.97rem] font-medium hover:text-blue-ink">
            {app.name}
          </Link>
          <p className="line-clamp-2 text-[0.88rem] leading-snug text-muted">{note ?? app.tagline}</p>
          <div className="mt-1 flex items-center gap-3 text-[0.78rem] text-faint">
            <HealthBadge health={app.health} />
            <PlatformLine platforms={app.platforms} />
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <HeartButton slug={app.slug} name={app.name} size={17} />
          <GetButton slug={app.slug} />
        </div>
      </div>
    </li>
  );
}

export function AppList({ apps, columns = 1, compact = false }: { apps: CatalogApp[]; columns?: 1 | 2 | 3; compact?: boolean }) {
  const grid = columns === 3 ? "md:grid-cols-2 xl:grid-cols-3" : columns === 2 ? "md:grid-cols-2" : "";
  // Each column is its own list so the "last row has no divider" rule holds per column.
  if (columns === 1) {
    return (
      <ul>
        {apps.map((a) => (
          <AppRow key={a.slug} app={a} compact={compact} />
        ))}
      </ul>
    );
  }
  return (
    <ul className={`grid gap-x-10 ${grid}`}>
      {apps.map((a) => (
        <AppRow key={a.slug} app={a} compact={compact} />
      ))}
    </ul>
  );
}
