import type { ErrorComponentProps } from "@tanstack/react-router";
import { Link } from "./link";
import { Container } from "./page-header";
import { SearchBox } from "./search-box";

export function NotFoundPage() {
  return (
    <Container className="max-w-2xl py-20">
      <h1 className="font-display text-5xl tracking-tight">This page isn&apos;t in the directory</h1>
      <p className="mt-4 text-lg text-muted">The link may be old, or the app may have been removed. Search for what you were looking for:</p>
      <div className="mt-6">
        <SearchBox />
      </div>
      <Link href="/discover" className="prose-link mt-6 inline-block">
        Go to the home page
      </Link>
    </Container>
  );
}

export function ErrorPage({ error, reset }: ErrorComponentProps) {
  console.error(error);
  return (
    <Container className="max-w-2xl py-20">
      <h1 className="font-display text-5xl tracking-tight">Something went wrong</h1>
      <p className="mt-4 text-lg text-muted">The page couldn&apos;t load. Try again in a moment.</p>
      <div className="mt-6 flex gap-4">
        <button type="button" onClick={reset} className="rounded-full bg-ink px-5 py-2 text-paper hover:opacity-85">
          Try again
        </button>
        <Link href="/discover" className="prose-link self-center">
          Go to the home page
        </Link>
      </div>
    </Container>
  );
}
