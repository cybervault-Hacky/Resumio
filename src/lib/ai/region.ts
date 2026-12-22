import "server-only";
import { env } from "@/lib/env";
import type { AiAvailability } from "./tasks";

/** EEA, UK and Switzerland. Google allows only its paid service for people there. */
const PAID_ONLY = new Set(
  "AT BE BG HR CY CZ DK EE FI FR DE GR HU IS IE IT LV LI LT LU MT NL NO PL PT RO SK SI ES SE GB CH".split(
    " ",
  ),
);

const COUNTRY_HEADERS = ["x-vercel-ip-country", "cf-ipcountry", "cloudfront-viewer-country"];

/** Whether AI can be offered to this visitor. Hosts that do not report a country count as allowed. */
export function aiAvailability(headers: Headers): AiAvailability {
  if (!env.gemini.apiKey) return "unavailable";
  if (env.gemini.isPaidTier) return "available";
  const country = COUNTRY_HEADERS.map((name) => headers.get(name)).find(Boolean);
  return country && PAID_ONLY.has(country.toUpperCase()) ? "region" : "available";
}
