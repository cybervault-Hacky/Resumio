import "server-only";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { text } from "@/lib/resume/schema";

export const profileSchema = z.object({
  headline: text(120),
  phone: text(40),
  location: text(120),
  website: text(300),
  linkedin: text(300),
  github: text(300),
});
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
