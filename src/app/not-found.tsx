import Link from "next/link";
import { Container } from "@/components/page-header";
import { SearchBox } from "@/components/search-box";

export default function NotFound() {
  return (
    <Container className="max-w-2xl py-20">
      <h1 className="font-display text-5xl tracking-tight">This page isn&apos;t in the directory</h1>
      <p className="mt-4 text-lg text-muted">The link may be old, or the app may have been removed. Search for what you were looking for:</p>
      <div className="mt-6">
        <SearchBox />
      </div>
      <Link href="/" className="prose-link mt-6 inline-block">
        Go to the home page
      </Link>
    </Container>
  );
}
