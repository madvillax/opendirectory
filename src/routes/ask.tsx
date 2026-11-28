import { useState, useTransition } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AppRow } from "@/components/app-row";
import { Container, PageHeader } from "@/components/page-header";
import type { CatalogApp } from "@/lib/catalog-types";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/ask")({
  validateSearch: (raw: Record<string, unknown>): { q?: string } => (typeof raw.q === "string" && raw.q ? { q: raw.q.slice(0, 500) } : {}),
  head: () => ({
    meta: seo({
      title: "Ask AI",
      description: "Describe what you need in your own words and get open-source app recommendations from the catalog.",
    }),
  }),
  component: AskPage,
});

interface AskResponse {
  mode: "ai" | "keyword";
  answer: string;
  followUp: string;
  picks: { app: CatalogApp; reason: string }[];
}

const EXAMPLES = [
  "I edit family videos on an old Windows laptop",
  "A Notion replacement that works offline on Linux",
  "Keep my passwords safe on my phone and computer",
  "Back up my phone photos without Google",
];

function AskClient() {
  const initial = Route.useSearch().q ?? "";
  const [question, setQuestion] = useState(initial);
  const [result, setResult] = useState<AskResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function ask(q: string) {
    setError(null);
    startTransition(async () => {
      try {
        const res = await fetch("/api/ask", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question: q }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? "Something went wrong.");
          setResult(null);
        } else {
          setResult(data);
        }
      } catch {
        setError("Couldn't reach opendirectory. Check your connection and try again.");
      }
    });
  }

  return (
    <div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (question.trim().length >= 3) ask(question.trim());
        }}
      >
        <label htmlFor="question" className="font-display text-xl">
          What do you want to do?
        </label>
        <textarea
          id="question"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) e.currentTarget.form?.requestSubmit();
          }}
          rows={3}
          maxLength={500}
          placeholder="For example: I want to record my screen for tutorials on a Mac"
          className="mt-3 w-full resize-y rounded-2xl border border-line bg-paper p-4 text-lg outline-none focus:border-ink"
        />
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={pending || question.trim().length < 3}
            className="rounded-full bg-ink px-6 py-3 font-medium text-paper transition-opacity hover:opacity-85 disabled:opacity-40"
          >
            {pending ? "Finding apps…" : "Find apps"}
          </button>
          <span className="text-sm text-muted">{question.length}/500</span>
        </div>
      </form>

      {!result && !pending && (
        <div className="mt-8">
          <p className="text-sm text-muted">Or try one of these:</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {EXAMPLES.map((ex) => (
              <li key={ex}>
                <button
                  type="button"
                  onClick={() => {
                    setQuestion(ex);
                    ask(ex);
                  }}
                  className="rounded-full bg-blue-soft px-4 py-2 text-left text-[0.95rem] hover:bg-line"
                >
                  {ex}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div aria-live="polite" className="mt-10">
        {error && <p className="rounded-2xl border border-bad p-4 text-bad">{error}</p>}
        {pending && <p className="text-muted">Reading the catalog…</p>}
        {result && !pending && (
          <section>
            <p className="max-w-[68ch] text-lg">{result.answer}</p>
            {result.picks.length > 0 && (
              <ul className="mt-6">
                {result.picks.map((p) => (
                  <AppRow key={p.app.slug} app={p.app} note={p.reason} />
                ))}
              </ul>
            )}
            {result.followUp && (
              <p className="mt-6 rounded-2xl bg-blue-soft p-4">
                <span className="font-medium">To narrow it down: </span>
                {result.followUp}
              </p>
            )}
            {result.mode === "keyword" && (
              <p className="mt-6 text-sm text-muted">Set ANTHROPIC_API_KEY on the server to turn on AI answers.</p>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

function AskPage() {
  return (
    <>
      <PageHeader
        title="What do you need an app for?"
        intro="Describe it in your own words. The AI guide answers using only apps from this catalog, so every suggestion has been checked by an editor."
      />
      <Container className="max-w-[880px]">
        <AskClient />
      </Container>
    </>
  );
}
