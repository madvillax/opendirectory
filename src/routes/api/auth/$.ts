import { createFileRoute } from "@tanstack/react-router";
import { getAuth } from "@/lib/auth";

/** Better Auth's endpoints: /api/auth/sign-in/social, /api/auth/callback/google, /api/auth/sign-out, … */
export const Route = createFileRoute("/api/auth/$")({
  server: {
    handlers: {
      GET: ({ request }) => getAuth().handler(request),
      POST: ({ request }) => getAuth().handler(request),
    },
  },
});
