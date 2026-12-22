import "server-only";
import { env } from "@/lib/env";

/** Hosts this site is served from: APP_URL plus ADDITIONAL_HOSTS. */
export const allowedHosts: string[] = [
  URL.canParse(env.appUrl) ? new URL(env.appUrl).host : "localhost:3000",
  ...env.additionalHosts,
  ...(env.isProduction ? [] : ["localhost:3000"]),
];

const patterns = allowedHosts.map(
  (host) =>
    new RegExp(
      `^${host
        .toLowerCase()
        .split("*")
        .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
        .join("[a-z0-9-]+")}$`,
    ),
);

export function isAllowedHost(host: string): boolean {
  return patterns.some((pattern) => pattern.test(host.toLowerCase()));
}
