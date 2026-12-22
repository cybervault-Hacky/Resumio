import "server-only";
import { and, asc, count, desc, eq } from "drizzle-orm";
import { db, type Transaction } from "@/db";
import { coverLetters, resumes, resumeSections, users } from "@/db/schema";
import { ApiError } from "@/lib/api-error";
import { assertTemplateAccess, getEntitlements, upgradeRequired } from "@/lib/entitlements";
import { headerContent } from "@/lib/resume/layout/templates";
import { sectionSchema, type TemplateId } from "@/lib/resume/schema";
import { coverLetterDocumentSchema, type CoverLetterDocument, type LetterSender } from "./schema";

export interface StoredCoverLetter {
  id: string;
  version: number;
  updatedAt: Date;
  resumeId: string | null;
  document: CoverLetterDocument;
  sender: LetterSender;
}

const owned = (userId: string, id: string) => and(eq(coverLetters.id, id), eq(coverLetters.userId, userId));

const notFound = () => new ApiError(404, "not_found", "This cover letter does not exist.");

type Row = typeof coverLetters.$inferSelect;

function toStored(row: Row): StoredCoverLetter {
  const document = coverLetterDocumentSchema.parse({
    jobTitle: row.jobTitle,
    company: row.company,
    jobDescription: row.jobDescription,
    experienceIds: row.experienceIds,
    templateId: row.templateId,
    body: row.body,
  });
  return {
    id: row.id,
    version: row.version,
    updatedAt: row.updatedAt,
    resumeId: row.resumeId,
    document,
    sender: row.sender as LetterSender,
  };
}

/** Locks the user row, so two requests at the same moment cannot both pass the limit. */
async function assertRoom(tx: Transaction, userId: string) {
  await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for("update");
  const entitlements = await getEntitlements(userId, tx);
  const [row] = await tx.select({ total: count() }).from(coverLetters).where(eq(coverLetters.userId, userId));
  const total = row?.total ?? 0;
  const { coverLetters: limit } = entitlements.limits;
  if (total >= limit) {
    throw entitlements.plan === "free"
      ? upgradeRequired("The Free plan does not include cover letters. Upgrade to write them.")
      : new ApiError(403, "limit_reached", `You have reached the limit of ${limit} cover letters.`);
  }
  return entitlements;
}

export async function createCoverLetter(
  user: { id: string },
  input: { resumeId: string; jobTitle: string; company: string; templateId: TemplateId },
): Promise<string> {
  return db.transaction(async (tx) => {
    const entitlements = await assertRoom(tx, user.id);
    const [resume] = await tx
      .select()
      .from(resumes)
      .where(and(eq(resumes.id, input.resumeId), eq(resumes.userId, user.id)));
    if (!resume) throw notFound();
    await assertTemplateAccess(entitlements, input.templateId, tx);

    const sections = await tx
      .select()
      .from(resumeSections)
      .where(eq(resumeSections.resumeId, input.resumeId))
      .orderBy(asc(resumeSections.position));
    const parsed = sections.map((row) =>
      sectionSchema.parse({
        id: row.id,
        type: row.type,
        title: row.title,
        isVisible: row.isVisible,
        content: row.content,
      }),
    );
    const personal = parsed.find((section) => section.type === "personal");
    const sender = personal ? headerContent(personal) : { name: "", headline: "", contacts: [] };
    // Everything is relevant until the user says otherwise in the editor.
    const experienceIds = parsed
      .filter((section) => section.type === "experience" || section.type === "projects")
      .flatMap((section) => section.content.items.map((item) => item.id));

    const [row] = await tx
      .insert(coverLetters)
      .values({
        userId: user.id,
        resumeId: input.resumeId,
        templateId: input.templateId,
        jobTitle: input.jobTitle.trim(),
        company: input.company.trim(),
        experienceIds,
        sender,
      })
      .returning({ id: coverLetters.id });
    return row!.id;
  });
}

export async function getCoverLetter(userId: string, id: string): Promise<StoredCoverLetter | null> {
  const [row] = await db.select().from(coverLetters).where(owned(userId, id));
  return row ? toStored(row) : null;
}

export async function requireCoverLetter(userId: string, id: string): Promise<StoredCoverLetter> {
  const letter = await getCoverLetter(userId, id);
  if (!letter) throw notFound();
  return letter;
}

export async function listCoverLetters(userId: string, limit = 100): Promise<StoredCoverLetter[]> {
  const rows = await db
    .select()
    .from(coverLetters)
    .where(eq(coverLetters.userId, userId))
    .orderBy(desc(coverLetters.updatedAt))
    .limit(limit);
  return rows.map(toStored);
}

export async function countCoverLetters(userId: string): Promise<number> {
  const [row] = await db.select({ total: count() }).from(coverLetters).where(eq(coverLetters.userId, userId));
  return row?.total ?? 0;
}

export async function deleteCoverLetter(userId: string, id: string): Promise<void> {
  const deleted = await db.delete(coverLetters).where(owned(userId, id)).returning({ id: coverLetters.id });
  if (deleted.length === 0) throw notFound();
}

/**
 * Saves a whole letter. `version` is the one the editor loaded. If the stored version has
 * moved on, nothing is written and the caller gets a 409.
 */
export async function saveCoverLetter(
  userId: string,
  id: string,
  version: number,
  document: CoverLetterDocument,
): Promise<{ version: number; updatedAt: Date }> {
  return db.transaction(async (tx) => {
    const [current] = await tx.select().from(coverLetters).where(owned(userId, id)).for("update");
    if (!current) throw notFound();
    if (current.version !== version) {
      throw new ApiError(409, "version_conflict", "This cover letter was changed in another tab or device.", {
        version: current.version,
      });
    }
    if (current.templateId !== document.templateId) {
      await assertTemplateAccess(await getEntitlements(userId, tx), document.templateId, tx);
    }
    const [saved] = await tx
      .update(coverLetters)
      .set({
        jobTitle: document.jobTitle.trim(),
        company: document.company.trim(),
        jobDescription: document.jobDescription,
        experienceIds: document.experienceIds,
        templateId: document.templateId,
        body: document.body,
        version: version + 1,
        updatedAt: new Date(),
      })
      .where(eq(coverLetters.id, id))
      .returning({ version: coverLetters.version, updatedAt: coverLetters.updatedAt });
    return saved!;
  });
}
