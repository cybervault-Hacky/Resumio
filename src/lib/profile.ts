import "server-only";
import { eq } from "drizzle-orm";
import type { z } from "zod";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { personalSchema } from "@/lib/resume/schema";

export const profileSchema = personalSchema.omit({ fullName: true, email: true });
export type Profile = z.output<typeof profileSchema>;

const EMPTY: Profile = { headline: "", phone: "", location: "", website: "", linkedin: "", github: "" };

export async function getProfile(userId: string): Promise<Profile> {
  const [row] = await db
    .select({
      headline: profiles.headline,
      phone: profiles.phone,
      location: profiles.location,
      website: profiles.website,
      linkedin: profiles.linkedin,
      github: profiles.github,
    })
    .from(profiles)
    .where(eq(profiles.userId, userId));
  return row ?? EMPTY;
}

export async function saveProfile(userId: string, input: Profile): Promise<void> {
  const values = Object.fromEntries(
    Object.entries(input).map(([key, value]) => [key, value.trim()]),
  ) as Profile;
  await db
    .insert(profiles)
    .values({ userId, ...values })
    .onConflictDoUpdate({ target: profiles.userId, set: { ...values, updatedAt: new Date() } });
}
