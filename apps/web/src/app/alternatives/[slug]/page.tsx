import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AppList } from "@/components/app-row";
import { Container, PageHeader } from "@/components/page-header";
import { PROPRIETARY, proprietaryBySlug } from "@/data/taxonomy";
import { getCatalog } from "@/lib/catalog";
import { alternativesFor } from "@/lib/recommend";

export function generateStaticParams() {
  return PROPRIETARY.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/alternatives/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = proprietaryBySlug(slug);
  return p
    ? {
        title: `Open-source alternatives to ${p.name}`,
        description: `Free, open-source apps for ${p.useCase} that replace ${p.name}.`,
      }
    : { title: "Not found" };
}

async function Alternatives({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = proprietaryBySlug(slug);
  if (!product) notFound();
  const apps = alternativesFor(slug, await getCatalog());

  return (
    <>
      <PageHeader
        crumbs={[{ href: "/alternatives", label: "Alternatives" }]}
        title={
          <>
            Instead of <span className="struck">{product.name}</span>
          </>
        }
        intro={
          apps.length > 0
            ? `${apps.length} open-source ${apps.length === 1 ? "app" : "apps"} for ${product.useCase}, healthiest first.`
            : `We haven't listed an open-source replacement for ${product.name} yet.`
        }
      />
      <Container className="max-w-[880px]">
        {apps.length > 0 ? (
          <div className="border-t border-line">
            <AppList apps={apps} />
          </div>
        ) : (
          <p>
            Know a good one?{" "}
            <Link href="/submit" className="prose-link">
              Submit it for review
            </Link>
            .
          </p>
        )}
      </Container>
    </>
  );
}

export default function AlternativePage({ params }: PageProps<"/alternatives/[slug]">) {
  return (
    <Suspense fallback={<Container className="py-16 text-muted">Loading…</Container>}>
      <Alternatives params={params} />
    </Suspense>
  );
}
