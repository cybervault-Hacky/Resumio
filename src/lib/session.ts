import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth, type SessionUser } from "@/lib/auth";

/** The current session, read from the database once per request. */
export const getSession = cache(async () => auth.api.getSession({ headers: await headers() }));

/** For pages: returns the signed-in user or sends the visitor to the login page. */
export async function requireUser(returnTo = "/dashboard"): Promise<SessionUser> {
  const session = await getSession();
  if (!session) redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  return session.user;
}
