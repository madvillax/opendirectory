import type { Metadata } from "next";
import { Suspense } from "react";
import { Container, PageHeader } from "@/components/page-header";
import { AskClient } from "./ask-client";

export const metadata: Metadata = {
  title: "Ask AI",
  description: "Describe what you need in your own words and get open-source app recommendations from the catalog.",
};

export default function AskPage() {
  return (
    <>
      <PageHeader
        title="What do you need an app for?"
        intro="Describe it in your own words. The AI guide answers using only apps from this catalog, so every suggestion has been checked by an editor."
      />
      <Container className="max-w-[880px]">
        <Suspense>
          <AskClient />
        </Suspense>
      </Container>
    </>
  );
}
