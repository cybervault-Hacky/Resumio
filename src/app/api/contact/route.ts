import { after } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { contactMessages } from "@/db/schema";
import { json, publicRoute, readJson } from "@/lib/api";
import { auth } from "@/lib/auth";
import { isEmailConfigured, sendEmail } from "@/lib/email";
import { env } from "@/lib/env";
import { clientIp, enforceRateLimit } from "@/lib/rate-limit";
import { text } from "@/lib/resume/schema";

const schema = z.object({
  name: text(100).refine((value) => value.trim(), "Enter your name."),
  email: z.email("Enter a valid email address.").max(254),
  message: text(4000).refine(
    (value) => value.trim().length >= 10,
    "Write a message of at least 10 characters.",
  ),
  /** Hidden from people. Only automated form fillers complete it. */
  website: z.string().max(200).optional(),
});

export const POST = publicRoute(async ({ request }) => {
  await enforceRateLimit(`contact:${clientIp(request.headers)}`, { limit: 5, windowSeconds: 3600 });
  const input = await readJson(request, schema, 20 * 1024);
  if (input.website) return json({ ok: true });
  // A ceiling for the whole site, in case the per-address limit is dodged.
  await enforceRateLimit("contact:all", { limit: 200, windowSeconds: 86_400 });

  const session = await auth.api.getSession({ headers: request.headers });
  const name = input.name.trim();
  const message = input.message.trim();
  await db.insert(contactMessages).values({ userId: session?.user.id, name, email: input.email, message });

  const { supportEmail } = env.business;
  if (supportEmail && isEmailConfigured) {
    after(async () => {
      try {
        await sendEmail({
          to: supportEmail,
          replyTo: input.email,
          subject: `Message from ${name.replace(/\s+/g, " ")}`,
          text: `${message}\n\nFrom: ${name} <${input.email}>`,
        });
      } catch (error) {
        console.error(
          "[contact] forwarding failed, the message is in contact_messages:",
          (error as Error).message,
        );
      }
    });
  }
  return json({ ok: true });
});
