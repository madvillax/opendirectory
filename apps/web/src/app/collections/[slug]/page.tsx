import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AppList } from "@/components/app-row";
import { Container, PageHeader } from "@/components/page-header";
import { COLLECTIONS, collectionBySlug } from "@/data/taxonomy";
import { getCollectionsWithApps } from "@/lib/catalog";

export function generateStaticParams() {
  return COLLECTIONS.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/collections/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const c = collectionBySlug(slug);
  return c ? { title: c.title, description: c.description } : { title: "Collection not found" };
}

async function Collection({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const collection = (await getCollectionsWithApps()).find((c) => c.slug === slug);
  if (!collection) notFound();
  return (
    <>
      <PageHeader title={collection.title} intro={collection.description} crumbs={[{ href: "/collections", label: "Collections" }]} />
      <Container className="max-w-[880px]">
        <div className="border-t border-line">
          <AppList apps={collection.resolved} />
        </div>
      </Container>
    </>
  );
}

export default function CollectionPage({ params }: PageProps<"/collections/[slug]">) {
  return (
    <Suspense fallback={<Container className="py-16 text-muted">Loading…</Container>}>
      <Collection params={params} />
    </Suspense>
  );
}
