import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { Container } from "@/components/page-header";
import { adminConfigured } from "@/lib/admin-auth";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Editor sign-in", robots: { index: false } };

/** Reads ADMIN_TOKEN at request time, so changing it doesn't need a rebuild. */
async function LoginBody() {
  await connection();
  return adminConfigured() ? (
    <LoginForm />
  ) : (
    <p className="mt-4 text-muted">
      The review queue is turned off. Set <code className="font-mono">ADMIN_TOKEN</code> (16+ characters) in{" "}
      <code className="font-mono">apps/web/.env.local</code> and restart the server.
    </p>
  );
}

export default function LoginPage() {
  return (
    <Container className="max-w-md py-16">
      <h1 className="font-display text-4xl">Editor sign-in</h1>
      <Suspense>
        <LoginBody />
      </Suspense>
    </Container>
  );
}
