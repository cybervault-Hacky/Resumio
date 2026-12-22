import "server-only";

/** Turns parts such as a name and a document title into "Asha-Patil-Data-Analyst.pdf". */
export function pdfFileName(parts: string[], fallback: string): string {
  const clean = (value: string) =>
    value
      .normalize("NFKD")
      .replace(/\p{M}/gu, "")
      .replace(/[^A-Za-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  const words = parts.map(clean).filter(Boolean).join("-").slice(0, 80).replace(/-+$/, "");
  return `${words || fallback}.pdf`;
}

export function pdfResponse(file: Uint8Array<ArrayBuffer>, name: string): Response {
  return new Response(file, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Length": String(file.byteLength),
      // `name` only holds letters, digits, hyphens and a dot, so it needs no escaping.
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
