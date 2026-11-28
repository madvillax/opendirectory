import { Link } from "./link";
import type { CatalogApp } from "@/lib/catalog-types";
import type { Collection } from "@/lib/types";
import { AppIcon } from "./app-icon";

const TONES: Record<Collection["tone"], string> = {
  blue: "bg-blue-soft",
  black: "bg-green-soft",
  white: "bg-red-soft",
};

export function CollectionTile({ collection, apps }: { collection: Collection; apps: CatalogApp[] }) {
  return (
    <Link
      href={`/collections/${collection.slug}`}
      className={`group flex min-h-[260px] flex-col justify-between rounded-[22px] p-6 transition-shadow hover:lift ${TONES[collection.tone]}`}
    >
      <div>
        <p className="text-[0.8rem] text-muted">{apps.length} apps</p>
        <h3 className="mt-1 font-display text-[1.45rem] leading-tight">{collection.title}</h3>
        <p className="mt-2 line-clamp-3 text-[0.9rem] text-muted">{collection.description}</p>
      </div>
      <div className="mt-6 flex gap-2">
        {apps.slice(0, 5).map((a) => (
          <AppIcon key={a.slug} name={a.name} slug={a.slug} iconOwner={a.iconOwner} size={40} />
        ))}
      </div>
    </Link>
  );
}
