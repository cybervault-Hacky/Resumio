import "server-only";

function read(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value || undefined;
}

function list(name: string): string[] {
  return (read(name) ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function resolveAppUrl(): string {
  const vercelHost = read("VERCEL_PROJECT_PRODUCTION_URL");
  const url = read("APP_URL") ?? (vercelHost ? `https://${vercelHost}` : "http://localhost:3000");
  return url.replace(/\/+$/, "");
}

/** Server-only configuration. Values are never sent to the browser. */
export const env = {
  isProduction: process.env.NODE_ENV === "production",
  appUrl: resolveAppUrl(),
  databaseUrl: read("DATABASE_URL"),
  authSecret: read("BETTER_AUTH_SECRET"),
  additionalHosts: list("ADDITIONAL_HOSTS"),
  /** Header in which the hosting platform puts the visitor's address. */
  clientIpHeader: (read("CLIENT_IP_HEADER") ?? "x-forwarded-for").toLowerCase(),
  /** True for `next dev` shown inside another site, such as a cloud workspace preview. */
  isEmbeddedDevPreview: process.env.NODE_ENV === "development" && Boolean(read("DEV_ALLOWED_ORIGINS")),

  gemini: {
    apiKey: read("GEMINI_API_KEY"),
    model: read("GEMINI_MODEL") ?? "gemini-3.5-flash-lite",
    dailyRequestLimit: Number(read("AI_DAILY_REQUEST_LIMIT") ?? 500),
    /** Google applies different data rules to unpaid and paid projects. */
    isPaidTier: read("GEMINI_PAID_TIER") === "true",
  },

  smtp: {
    host: read("SMTP_HOST"),
    port: Number(read("SMTP_PORT") ?? 587),
    user: read("SMTP_USER"),
    password: read("SMTP_PASSWORD"),
    from: read("EMAIL_FROM"),
  },

  razorpay: {
    enabled: read("PAYMENTS_ENABLED") === "true",
    /** Only ever pointed somewhere else by tests. */
    baseUrl: (read("RAZORPAY_BASE_URL") ?? "https://api.razorpay.com").replace(/\/+$/, ""),
    keyId: read("RAZORPAY_KEY_ID"),
    keySecret: read("RAZORPAY_KEY_SECRET"),
    webhookSecret: read("RAZORPAY_WEBHOOK_SECRET"),
    proPlanId: read("RAZORPAY_PRO_PLAN_ID"),
  },

  business: {
    supportEmail: read("SUPPORT_EMAIL"),
    legalName: read("LEGAL_NAME"),
    legalAddress: read("LEGAL_ADDRESS"),
    grievanceOfficer: read("GRIEVANCE_OFFICER"),
  },
} as const;

/** Called once when the server starts, so a bad deployment fails loudly and early. */
export function assertServerConfig(): void {
  const problems: string[] = [];
  if (!env.databaseUrl) problems.push("DATABASE_URL is not set.");
  if (!env.authSecret) problems.push("BETTER_AUTH_SECRET is not set.");
  else if (env.authSecret.length < 32) {
    problems.push("BETTER_AUTH_SECRET must be at least 32 characters.");
  }
  if (!URL.canParse(env.appUrl)) problems.push("APP_URL is not a valid address.");
  if (!Number.isInteger(env.gemini.dailyRequestLimit) || env.gemini.dailyRequestLimit < 0) {
    problems.push("AI_DAILY_REQUEST_LIMIT must be a whole number.");
  }
  const exposed = Object.keys(process.env).filter((name) =>
    /^NEXT_PUBLIC_.*(KEY_SECRET|SECRET|GEMINI|DATABASE|PASSWORD)/.test(name),
  );
  if (exposed.length > 0) {
    problems.push(`Secrets must not use the NEXT_PUBLIC_ prefix: ${exposed.join(", ")}.`);
  }
  if (problems.length > 0) {
    throw new Error(`Resumio cannot start:\n- ${problems.join("\n- ")}\nSee .env.example.`);
  }
}
