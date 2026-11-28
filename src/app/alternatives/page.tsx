import type { Metadata } from "next";
import Link from "next/link";
import { AppIcon } from "@/components/app-icon";
import { Container, PageHeader } from "@/components/page-header";
import { getAlternativeIndex } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Open-source alternatives to popular apps",
  description: "Find free, open-source replacements for Photoshop, Microsoft Office, Notion, 1Password and more.",
};

export default async function AlternativesPage() {
  const index = (await getAlternativeIndex()).sort((a, b) => a.name.localeCompare(b.name));
  return (
    <>
      <PageHeader
        title="Replace the apps you pay for"
        intro="Pick the app you use today to see open-source replacements, sorted by how well they're maintained."
      />
      <Container>
        <ul className="grid gap-x-10 border-t border-line sm:grid-cols-2 lg:grid-cols-3">
          {index.map((p) => (
            <li key={p.slug} className="border-b border-line">
              <Link href={`/alternatives/${p.slug}`} className="group flex items-center justify-between gap-4 py-4">
                <span className="min-w-0">
                  <span className="block text-[1rem] group-hover:text-blue-ink">{p.name}</span>
                  <span className="block truncate text-[0.85rem] text-muted">
                    {p.apps.length} {p.apps.length === 1 ? "alternative" : "alternatives"} for {p.useCase}
                  </span>
                </span>
                <span className="flex shrink-0 -space-x-2">
                  {p.apps.slice(0, 3).map((a) => (
                    <span key={a.slug} className="rounded-[23%] ring-2 ring-paper">
                      <AppIcon name={a.name} slug={a.slug} iconOwner={a.iconOwner} size={28} />
                    </span>
                  ))}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </>
  );
}
