import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { json, readJson, userRoute } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { cancelForAccount } from "@/lib/billing/service";
import { auth } from "@/lib/auth";
import { enforceRateLimit } from "@/lib/rate-limit";

const schema = z.object({ password: z.string().min(1, "Enter your password.").max(128) });

/** Deletes the account and everything that belongs to it. Foreign keys remove the rest. */
export const DELETE = userRoute(async ({ request, user }) => {
  await enforceRateLimit(`account-delete:${user.id}`, { limit: 5, windowSeconds: 900 });
  const { password } = await readJson(request, schema, 1024);
  try {
    await auth.api.verifyPassword({ body: { password }, headers: request.headers });
  } catch {
    throw new ApiError(400, "invalid_password", "That password is not correct.");
  }

  const signOut = await auth.api.signOut({ headers: request.headers, asResponse: true });
  // The Terms promise that deleting the account cancels Pro, so nothing keeps being charged.
  await cancelForAccount(user.id);
  await db.delete(users).where(eq(users.id, user.id));

  const response = json({ ok: true });
  for (const cookie of signOut.headers.getSetCookie()) response.headers.append("Set-Cookie", cookie);
  return response;
});
