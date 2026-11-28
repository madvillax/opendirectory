import { createFileRoute } from "@tanstack/react-router";
import { AppGrid } from "@/components/app-card";
import { CATEGORY_ICONS } from "@/components/icons";
import { Container, PageHeader } from "@/components/page-header";
import { categoryBySlug } from "@/data/taxonomy";
import { seo } from "@/lib/seo";
import { fetchCategory } from "@/server/catalog";

export const Route = createFileRoute("/categories/$slug")({
  loader: ({ params }) => fetchCategory({ data: params.slug }),
  head: ({ params }) => {
    const c = categoryBySlug(params.slug);
    return { meta: c ? seo({ title: `Open-source ${c.name.toLowerCase()}`, description: c.description }) : seo({ title: "Category not found" }) };
  },
  component: CategoryPage,
});

function CategoryPage() {
  const { slug } = Route.useParams();
  const apps = Route.useLoaderData();
  // The loader already 404s unknown slugs.
  const category = categoryBySlug(slug)!;
  const Icon = CATEGORY_ICONS[slug];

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
