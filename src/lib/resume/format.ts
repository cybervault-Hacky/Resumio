import type { Personal } from "./schema";

/** "Apr 2021 – Present", or a single date when both are the same or only one is given. */
export function dateRange(start: string, end: string, isCurrent = false): string {
  const from = start.trim();
  const to = isCurrent ? "Present" : end.trim();
  return [...new Set([from, to])].filter(Boolean).join(" – ");
}

/** Splits a description into its lines, without the bullet characters people paste in. */
export function toLines(description: string): string[] {
  return description
    .split("\n")
    .map((line) => line.replace(/^\s*(?:[•◦▪●‣∙·*]|[-–—](?=\s))\s*/u, "").trim())
    .filter(Boolean);
}

/** Returns a safe http(s) address, or undefined when the text is not a link. */
export function toHref(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed || /\s/.test(trimmed)) return undefined;
  const candidate = /^[a-z][a-z\d+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`;
  if (!URL.canParse(candidate)) return undefined;
  const url = new URL(candidate);
  const isWeb = url.protocol === "https:" || url.protocol === "http:";
  return isWeb && url.hostname.includes(".") ? url.href : undefined;
}

export function displayUrl(value: string): string {
  return value
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .replace(/\/+$/, "");
}

/** Accepts a full profile address or just the handle. */
function profileUrl(value: string, prefix: string): string {
  const trimmed = value.trim().replace(/^@/, "");
  return trimmed && !/[./]/.test(trimmed) ? `${prefix}${trimmed}` : trimmed;
}

export interface Contact {
  text: string;
  href?: string;
}

export function contactLines(personal: Personal): Contact[] {
  const email = personal.email.trim();
  const phone = personal.phone.trim();
  const links = [
    profileUrl(personal.linkedin, "linkedin.com/in/"),
    profileUrl(personal.github, "github.com/"),
    personal.website.trim(),
  ];
  return [
    { text: email, href: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? `mailto:${email}` : undefined },
    {
      text: phone,
      href: /\d{6,}/.test(phone.replace(/\D/g, "")) ? `tel:${phone.replace(/[^\d+]/g, "")}` : undefined,
    },
    { text: personal.location.trim() },
    ...links.map((link) => ({ text: displayUrl(link), href: toHref(link) })),
  ].filter((contact) => contact.text);
}

/** Splits "SQL, Python (pandas, NumPy); Excel" without cutting inside brackets. */
export function splitSkills(value: string): string[] {
  return value
    .split(/[,;\n•|](?![^()]*\))/)
    .map((skill) => skill.trim())
    .filter(Boolean);
}
