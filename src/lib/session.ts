import "@tanstack/react-start/server-only";
import { redirect } from "@tanstack/react-router";
import { getRequest } from "@tanstack/react-start/server";
import { getAuth } from "./auth";

export interface Viewer {
  id: string;
  name: string;
  email: string;
  image: string | null;
  isEditor: boolean;
}

/** Editors are the Google accounts listed in ADMIN_EMAILS (comma-separated). */
export function isEditorEmail(email: string): boolean {
  const list = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.toLowerCase());
}

/** The signed-in user for the current request, or null. Server functions and server routes only. */
export async function getViewer(): Promise<Viewer | null> {
  const result = await getAuth().api.getSession({ headers: getRequest().headers });
  if (!result) return null;
  const u = result.user;
  return { id: u.id, name: u.name, email: u.email, image: u.image ?? null, isEditor: isEditorEmail(u.email) };
}

export class SignInRequired extends Error {
  constructor() {
    super("SIGN_IN_REQUIRED");
  }
}

/** For mutations from client components: throws an error the UI turns into a sign-in prompt. */
export async function requireViewer(): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) throw new SignInRequired();
  return viewer;
}

/** For editor pages and actions: signed-out people go to sign-in, others are refused. */
export async function requireEditor(returnTo = "/admin"): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) throw redirect({ to: "/sign-in", search: { redirect: returnTo } });
  if (!viewer.isEditor) throw new Error("This Google account isn't an editor. Ask to be added to ADMIN_EMAILS.");
  return viewer;
}
