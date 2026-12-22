import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const id = () => uuid("id").primaryKey().defaultRandom();
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

/* ---------------------------------------------------------------- Accounts */

export const users = pgTable("users", {
  id: id(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const sessions = pgTable(
  "sessions",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    token: text("token").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("sessions_user_id_idx").on(t.userId)],
);

export const accounts = pgTable(
  "accounts",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("accounts_user_id_idx").on(t.userId),
    uniqueIndex("accounts_provider_account_idx").on(t.providerId, t.accountId),
  ],
);

export const verifications = pgTable(
  "verifications",
  {
    id: id(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("verifications_identifier_idx").on(t.identifier)],
);

/** Request counters kept by the auth library for its own endpoints. */
export const authRateLimits = pgTable("auth_rate_limits", {
  id: id(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

/** Contact details a person keeps on file, used to pre-fill new resumes. */
export const profiles = pgTable("profiles", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  headline: text("headline").notNull().default(""),
  phone: text("phone").notNull().default(""),
  location: text("location").notNull().default(""),
  website: text("website").notNull().default(""),
  linkedin: text("linkedin").notNull().default(""),
  github: text("github").notNull().default(""),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/* ----------------------------------------------------------------- Resumes */

/** The visual design lives in code; this table decides which plan may use it. */
export const templates = pgTable(
  "templates",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    tier: text("tier", { enum: ["free", "pro"] }).notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [check("templates_tier_check", sql`${t.tier} in ('free', 'pro')`)],
);

export const resumes = pgTable(
  "resumes",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    templateId: text("template_id")
      .notNull()
      .references(() => templates.id, { onDelete: "restrict" }),
    title: text("title").notNull(),
    density: text("density", { enum: ["compact", "standard", "relaxed"] })
      .notNull()
      .default("standard"),
    /** Increases with every save, so two open tabs cannot overwrite each other. */
    version: integer("version").notNull().default(1),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("resumes_user_updated_idx").on(t.userId, t.updatedAt.desc()),
    index("resumes_template_id_idx").on(t.templateId),
    check("resumes_density_check", sql`${t.density} in ('compact', 'standard', 'relaxed')`),
  ],
);

export const resumeSections = pgTable(
  "resume_sections",
  {
    /** Generated in the editor. Only unique within its own resume. */
    id: uuid("id").notNull(),
    resumeId: uuid("resume_id")
      .notNull()
      .references(() => resumes.id, { onDelete: "cascade" }),
    type: text("type", {
      enum: [
        "personal",
        "summary",
        "experience",
        "education",
        "skills",
        "projects",
        "certifications",
        "languages",
        "awards",
        "custom",
      ],
    }).notNull(),
    title: text("title").notNull(),
    position: integer("position").notNull(),
    isVisible: boolean("is_visible").notNull().default(true),
    content: jsonb("content").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    primaryKey({ columns: [t.resumeId, t.id] }),
    index("resume_sections_position_idx").on(t.resumeId, t.position),
    uniqueIndex("resume_sections_single_type_idx")
      .on(t.resumeId, t.type)
      .where(sql`${t.type} <> 'custom'`),
    check(
      "resume_sections_type_check",
      sql`${t.type} in ('personal', 'summary', 'experience', 'education', 'skills', 'projects', 'certifications', 'languages', 'awards', 'custom')`,
    ),
  ],
);

export const coverLetters = pgTable(
  "cover_letters",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** Source of the letterhead and experience. The letter survives if it is deleted. */
    resumeId: uuid("resume_id").references(() => resumes.id, { onDelete: "set null" }),
    templateId: text("template_id")
      .notNull()
      .references(() => templates.id, { onDelete: "restrict" }),
    jobTitle: text("job_title").notNull(),
    company: text("company").notNull(),
    jobDescription: text("job_description").notNull().default(""),
    /** Ids of the experience and project entries the letter should draw on. */
    experienceIds: jsonb("experience_ids").$type<string[]>().notNull().default([]),
    /** Name and contact lines printed at the top. */
    sender: jsonb("sender").notNull(),
    body: text("body").notNull().default(""),
    version: integer("version").notNull().default(1),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("cover_letters_user_updated_idx").on(t.userId, t.updatedAt.desc()),
    index("cover_letters_resume_id_idx").on(t.resumeId),
    index("cover_letters_template_id_idx").on(t.templateId),
  ],
);

/** One row per AI request. Never stores prompts, resume text or responses. */
export const aiUsage = pgTable(
  "ai_usage",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    feature: text("feature").notNull(),
    status: text("status", { enum: ["pending", "succeeded", "failed"] }).notNull(),
    model: text("model").notNull(),
    /** Requests sent to the AI provider, including retries. */
    calls: integer("calls").notNull().default(1),
    inputTokens: integer("input_tokens"),
    outputTokens: integer("output_tokens"),
    errorCode: text("error_code"),
    durationMs: integer("duration_ms"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("ai_usage_user_created_idx").on(t.userId, t.createdAt),
    index("ai_usage_created_idx").on(t.createdAt),
    check("ai_usage_status_check", sql`${t.status} in ('pending', 'succeeded', 'failed')`),
  ],
);

/* ----------------------------------------------------------------- Billing */

export const subscriptions = pgTable(
  "subscriptions",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    plan: text("plan", { enum: ["pro", "lifetime"] }).notNull(),
    /**
     * pending: created, nothing paid yet. active: paid. past_due: a renewal failed and
     * the provider is retrying. cancelled / expired: no further charges.
     */
    status: text("status", {
      enum: ["pending", "active", "past_due", "cancelled", "expired"],
    }).notNull(),
    provider: text("provider").notNull().default("razorpay"),
    /** Subscription id for Pro, order id for Lifetime. */
    providerReference: text("provider_reference").notNull(),
    /** Access lasts until this moment. Null for Lifetime. */
    currentPeriodEnd: timestamp("current_period_end", { withTimezone: true }),
    cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("subscriptions_provider_reference_idx").on(t.provider, t.providerReference),
    index("subscriptions_user_id_idx").on(t.userId, t.status),
    check("subscriptions_plan_check", sql`${t.plan} in ('pro', 'lifetime')`),
    check(
      "subscriptions_status_check",
      sql`${t.status} in ('pending', 'active', 'past_due', 'cancelled', 'expired')`,
    ),
  ],
);

/** Kept without a link to the person after account deletion, for tax records. */
export const payments = pgTable(
  "payments",
  {
    id: id(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    subscriptionId: uuid("subscription_id").references(() => subscriptions.id, {
      onDelete: "set null",
    }),
    plan: text("plan", { enum: ["pro", "lifetime"] }).notNull(),
    provider: text("provider").notNull().default("razorpay"),
    providerPaymentId: text("provider_payment_id").notNull(),
    providerOrderId: text("provider_order_id"),
    amountInPaise: integer("amount_in_paise").notNull(),
    currency: text("currency").notNull().default("INR"),
    status: text("status", { enum: ["captured", "failed", "refunded"] }).notNull(),
    method: text("method"),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("payments_provider_payment_idx").on(t.provider, t.providerPaymentId),
    index("payments_user_created_idx").on(t.userId, t.createdAt.desc()),
    index("payments_subscription_id_idx").on(t.subscriptionId),
    check("payments_plan_check", sql`${t.plan} in ('pro', 'lifetime')`),
    check("payments_status_check", sql`${t.status} in ('captured', 'failed', 'refunded')`),
    check("payments_amount_check", sql`${t.amountInPaise} >= 0`),
  ],
);

/** Webhook deliveries already handled, so a repeated delivery is applied once. */
export const webhookEvents = pgTable(
  "webhook_events",
  {
    id: id(),
    provider: text("provider").notNull().default("razorpay"),
    eventId: text("event_id").notNull(),
    eventType: text("event_type").notNull(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("webhook_events_provider_event_idx").on(t.provider, t.eventId)],
);

/* ----------------------------------------------------------------- Support */

/** Fixed-window request counters for the application's own API. */
export const rateLimits = pgTable(
  "rate_limits",
  {
    key: text("key").primaryKey(),
    count: integer("count").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("rate_limits_expires_at_idx").on(t.expiresAt)],
);

export const contactMessages = pgTable(
  "contact_messages",
  {
    id: id(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    email: text("email").notNull(),
    message: text("message").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index("contact_messages_created_idx").on(t.createdAt),
    index("contact_messages_user_id_idx").on(t.userId),
  ],
);
