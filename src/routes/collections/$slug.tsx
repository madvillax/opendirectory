import { createFileRoute } from "@tanstack/react-router";
import { AppList } from "@/components/app-row";
import { Container, PageHeader } from "@/components/page-header";
import { collectionBySlug } from "@/data/taxonomy";
import { seo } from "@/lib/seo";
import { fetchCollection } from "@/server/catalog";

export const Route = createFileRoute("/collections/$slug")({
  loader: ({ params }) => fetchCollection({ data: params.slug }),
  head: ({ params }) => {
    const c = collectionBySlug(params.slug);
    return { meta: c ? seo({ title: c.title, description: c.description }) : seo({ title: "Collection not found" }) };
  },
  component: CollectionPage,
});

function CollectionPage() {
  const collection = Route.useLoaderData();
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
