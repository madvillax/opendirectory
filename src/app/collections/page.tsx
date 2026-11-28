import type { Metadata } from "next";
import { CollectionTile } from "@/components/collection-tile";
import { Container, PageHeader } from "@/components/page-header";
import { getCollectionsWithApps } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Collections",
  description: "Hand-picked sets of open-source apps for common goals.",
};

export default async function CollectionsPage() {
  const collections = await getCollectionsWithApps();
  return (
    <>
      <PageHeader
        title="Collections"
        intro="Hand-picked sets of apps for a goal, like setting up a new computer or getting Google off your phone."
      />
      <Container className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {collections.map((c) => (
          <CollectionTile key={c.slug} collection={c} apps={c.resolved} />
        ))}
      </Container>
    </>
  );
}
