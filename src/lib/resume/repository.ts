import "server-only";
import { isDeepStrictEqual } from "node:util";
import { and, asc, count, desc, eq, inArray, notInArray, sql } from "drizzle-orm";
import { db, type Transaction } from "@/db";
import { profiles, resumes, resumeSections, users } from "@/db/schema";
import { ApiError } from "@/lib/api-error";
import { assertTemplateAccess, getEntitlements, upgradeRequired } from "@/lib/entitlements";
import { createStarterSections } from "./defaults";
import { sectionSchema, type ResumeDocument, type Section, type TemplateId } from "./schema";

export interface StoredResume {
  id: string;
  version: number;
  createdAt: Date;
  updatedAt: Date;
  document: ResumeDocument;
}

type ResumeRow = typeof resumes.$inferSelect;
type SectionRow = typeof resumeSections.$inferSelect;

const owned = (userId: string, id: string) => and(eq(resumes.id, id), eq(resumes.userId, userId));

const notFound = () => new ApiError(404, "not_found", "This resume does not exist.");

function toSection(row: SectionRow): Section {
  return sectionSchema.parse({
    id: row.id,
    type: row.type,
    title: row.title,
    isVisible: row.isVisible,
    content: row.content,
  });
}

function toStored(row: ResumeRow, sections: SectionRow[]): StoredResume {
  return {
    id: row.id,
    version: row.version,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    document: {
      title: row.title,
      templateId: row.templateId as TemplateId,
      density: row.density,
      sections: sections.map(toSection),
    },
  };
}

export async function countResumes(userId: string): Promise<number> {
  const [row] = await db.select({ total: count() }).from(resumes).where(eq(resumes.userId, userId));
  return row?.total ?? 0;
}

export async function listResumes(userId: string, limit = 100): Promise<StoredResume[]> {
  const rows = await db
    .select()
    .from(resumes)
    .where(eq(resumes.userId, userId))
    .orderBy(desc(resumes.updatedAt))
    .limit(limit);
  if (rows.length === 0) return [];
  const sections = await db
    .select()
    .from(resumeSections)
    .where(
      inArray(
        resumeSections.resumeId,
        rows.map((row) => row.id),
      ),
    )
    .orderBy(asc(resumeSections.position));
  const byResume = Map.groupBy(sections, (section) => section.resumeId);
  return rows.map((row) => toStored(row, byResume.get(row.id) ?? []));
}

/** Titles and templates, for pickers. */
export async function listResumeTitles(
  userId: string,
): Promise<{ id: string; title: string; templateId: TemplateId }[]> {
  const rows = await db
    .select({ id: resumes.id, title: resumes.title, templateId: resumes.templateId })
    .from(resumes)
    .where(eq(resumes.userId, userId))
    .orderBy(desc(resumes.updatedAt));
  return rows.map((row) => ({ ...row, templateId: row.templateId as TemplateId }));
}

/** Returns null when the resume does not exist or belongs to someone else. */
export async function getResume(userId: string, id: string): Promise<StoredResume | null> {
  const [row] = await db.select().from(resumes).where(owned(userId, id));
  if (!row) return null;
  const sections = await db
    .select()
    .from(resumeSections)
    .where(eq(resumeSections.resumeId, id))
    .orderBy(asc(resumeSections.position));
  return toStored(row, sections);
}

export async function requireResume(userId: string, id: string): Promise<StoredResume> {
  const resume = await getResume(userId, id);
  if (!resume) throw notFound();
  return resume;
}

/** Locks the user row, so two requests at the same moment cannot both pass the limit. */
async function assertRoomForResume(tx: Transaction, userId: string) {
  await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for("update");
  const entitlements = await getEntitlements(userId, tx);
  const [row] = await tx.select({ total: count() }).from(resumes).where(eq(resumes.userId, userId));
  const total = row?.total ?? 0;
  const { resumes: limit } = entitlements.limits;
  if (total >= limit) {
    throw entitlements.plan === "free"
      ? upgradeRequired(`The Free plan includes ${limit} saved resume. Upgrade to add more.`)
      : new ApiError(403, "limit_reached", `You have reached the limit of ${limit} resumes.`);
  }
  return entitlements;
}

function sectionValues(resumeId: string, section: Section, position: number) {
  const { id, type, title, isVisible, content } = section;
  return { id, resumeId, type, title, isVisible, content, position };
}

export async function createResume(
  user: { id: string; name: string; email: string },
  input: { title: string; templateId: TemplateId },
): Promise<string> {
  return db.transaction(async (tx) => {
    const entitlements = await assertRoomForResume(tx, user.id);
    await assertTemplateAccess(entitlements, input.templateId, tx);
    const [profile] = await tx.select().from(profiles).where(eq(profiles.userId, user.id));
    const [row] = await tx
      .insert(resumes)
      .values({ userId: user.id, title: input.title.trim(), templateId: input.templateId })
      .returning({ id: resumes.id });
    const sections = createStarterSections({
      fullName: user.name,
      email: user.email,
      headline: profile?.headline ?? "",
      phone: profile?.phone ?? "",
      location: profile?.location ?? "",
      website: profile?.website ?? "",
      linkedin: profile?.linkedin ?? "",
      github: profile?.github ?? "",
    });
    await tx.insert(resumeSections).values(sections.map((section, i) => sectionValues(row!.id, section, i)));
    return row!.id;
  });
}

export async function duplicateResume(userId: string, id: string): Promise<string> {
  return db.transaction(async (tx) => {
    const [source] = await tx.select().from(resumes).where(owned(userId, id));
    if (!source) throw notFound();
    await assertRoomForResume(tx, userId);
    const [copy] = await tx
      .insert(resumes)
      .values({
        userId,
        title: `${source.title.slice(0, 93)} (copy)`,
        templateId: source.templateId,
        density: source.density,
      })
      .returning({ id: resumes.id });
    const sections = await tx.select().from(resumeSections).where(eq(resumeSections.resumeId, id));
    if (sections.length > 0) {
      await tx.insert(resumeSections).values(
        sections.map(({ id, type, title, position, isVisible, content }) => ({
          id,
          type,
          title,
          position,
          isVisible,
          content,
          resumeId: copy!.id,
        })),
      );
    }
    return copy!.id;
  });
}

export async function deleteResume(userId: string, id: string): Promise<void> {
  const deleted = await db.delete(resumes).where(owned(userId, id)).returning({ id: resumes.id });
  if (deleted.length === 0) throw notFound();
}

/**
 * Saves a whole resume. `version` is the one the editor loaded. If the stored version has
 * moved on, nothing is written and the caller gets a 409.
 */
export async function saveResume(
  userId: string,
  id: string,
  version: number,
  document: ResumeDocument,
): Promise<{ version: number; updatedAt: Date }> {
  return db.transaction(async (tx) => {
    const [current] = await tx.select().from(resumes).where(owned(userId, id)).for("update");
    if (!current) throw notFound();
    if (current.version !== version) {
      throw new ApiError(409, "version_conflict", "This resume was changed in another tab or device.", {
        version: current.version,
      });
    }
    if (current.templateId !== document.templateId) {
      await assertTemplateAccess(await getEntitlements(userId, tx), document.templateId, tx);
    }

    const { title, templateId, density, sections } = document;
    const [saved] = await tx
      .update(resumes)
      .set({ title, templateId, density, version: version + 1, updatedAt: new Date() })
      .where(eq(resumes.id, id))
      .returning({ version: resumes.version, updatedAt: resumes.updatedAt });

    // Only sections that changed are written, because autosave runs often.
    const stored = new Map(
      (await tx.select().from(resumeSections).where(eq(resumeSections.resumeId, id))).map((row) => [
        row.id,
        row,
      ]),
    );
    const keep = sections.map((section) => section.id);
    await tx
      .delete(resumeSections)
      .where(and(eq(resumeSections.resumeId, id), notInArray(resumeSections.id, keep)));
    const changed = sections
      .map((section, i) => sectionValues(id, section, i))
      .filter((next) => {
        const row = stored.get(next.id);
        return (
          !row ||
          !isDeepStrictEqual({ ...row, createdAt: 0, updatedAt: 0 }, { ...next, createdAt: 0, updatedAt: 0 })
        );
      });
    if (changed.length > 0) {
      await tx
        .insert(resumeSections)
        .values(changed)
        .onConflictDoUpdate({
          target: [resumeSections.resumeId, resumeSections.id],
          set: {
            type: sql`excluded.type`,
            title: sql`excluded.title`,
            position: sql`excluded.position`,
            isVisible: sql`excluded.is_visible`,
            content: sql`excluded.content`,
            updatedAt: new Date(),
          },
        });
    }
    return saved!;
  });
}
