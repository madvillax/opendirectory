import { createFileRoute } from "@tanstack/react-router";
import { AppList } from "@/components/app-row";
import { Link } from "@/components/link";
import { Container, PageHeader } from "@/components/page-header";
import { proprietaryBySlug } from "@/data/taxonomy";
import { seo } from "@/lib/seo";
import { fetchAlternatives } from "@/server/catalog";

export const Route = createFileRoute("/alternatives/$slug")({
  loader: ({ params }) => fetchAlternatives({ data: params.slug }),
  head: ({ params }) => {
    const p = proprietaryBySlug(params.slug);
    return {
      meta: p
        ? seo({ title: `Open-source alternatives to ${p.name}`, description: `Free, open-source apps for ${p.useCase} that replace ${p.name}.` })
        : seo({ title: "Not found" }),
    };
  },
  component: AlternativePage,
});

function AlternativePage() {
  const { product, apps } = Route.useLoaderData();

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
