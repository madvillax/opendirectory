import type { Metadata } from "next";
import Link from "next/link";
import { Container, PageHeader } from "@/components/page-header";
import { SubmitForm } from "./submit-form";

export const metadata: Metadata = {
  title: "Submit an app",
  description: "Submit your open-source application for review and listing on opendirectory.",
};

export default function SubmitPage() {
  return (
    <>
      <PageHeader
        title="Submit an app"
        intro="Built something open source, or found an app that deserves more users? Send it in. An editor reviews every submission."
      />
      <Container className="mt-10 grid gap-12 lg:grid-cols-[1fr_300px]">
        <div className="max-w-2xl">
          <SubmitForm />
        </div>
        <aside className="space-y-4 text-[0.97rem] lg:pt-12">
          <h2 className="font-display text-xl">What we look for</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>An OSI-approved open-source licence</li>
            <li>An app people install and use, not a library or framework</li>
            <li>Active maintenance and a working release</li>
            <li>Clear install instructions for at least one platform</li>
          </ul>
          <p>
            Read the full{" "}
            <Link href="/about#criteria" className="prose-link">
              quality criteria
            </Link>
            .
          </p>
        </aside>
      </Container>
    </>
  );
}
