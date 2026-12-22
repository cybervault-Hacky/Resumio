/** Accepts only paths on this site, so a login link cannot redirect somewhere else. */
export function safeReturnPath(value: unknown, fallback = "/dashboard"): string {
  if (typeof value !== "string" || !/^\/(?![/\\])/.test(value) || /[\\\n\r\t]/.test(value)) {
    return fallback;
  }
  return value;
}
