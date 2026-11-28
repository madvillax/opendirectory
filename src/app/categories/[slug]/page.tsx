import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AppGrid } from "@/components/app-card";
import { CATEGORY_ICONS } from "@/components/icons";
import { Container, PageHeader } from "@/components/page-header";
import { CATEGORIES, categoryBySlug } from "@/data/taxonomy";
import { getCatalog } from "@/lib/catalog";

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/categories/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const c = categoryBySlug(slug);
  return c ? { title: `Open-source ${c.name.toLowerCase()}`, description: c.description } : { title: "Category not found" };
}

async function Category({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const category = categoryBySlug(slug);
  if (!category) notFound();
  const Icon = CATEGORY_ICONS[slug];
  const apps = (await getCatalog())
    .filter((a) => a.category === slug)
    .sort((a, b) => (b.health.score ?? -1) - (a.health.score ?? -1));

  return (
    <>
      <PageHeader
        title={
          <span className="flex items-center gap-4">
            <span className="flex size-10 items-center justify-center rounded-xl bg-surface text-ink/70">
              <Icon size={20} strokeWidth={1.6} aria-hidden="true" />
            </span>
            {category.name}
          </span>
        }
        intro={category.description}
        wide
      />
      <Container wide>
        <p className="mb-5 text-[0.9rem] text-muted">
          <span className="text-ink">{apps.length}</span> apps, healthiest first
        </p>
        <AppGrid apps={apps} />
      </Container>
    </>
  );
}

export default function CategoryPage({ params }: PageProps<"/categories/[slug]">) {
  return (
    <Suspense fallback={<Container className="py-16 text-muted">Loading…</Container>}>
      <Category params={params} />
    </Suspense>
  );
}
