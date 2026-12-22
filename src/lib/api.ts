import "server-only";
import { z } from "zod";
import { ApiError } from "@/lib/api-error";
import { auth, type SessionUser } from "@/lib/auth";
import { isAllowedHost } from "@/lib/hosts";

const DEFAULT_BODY_LIMIT = 300 * 1024;

export function json(data: unknown, init?: ResponseInit): Response {
  return Response.json(data, {
    ...init,
    headers: { "Cache-Control": "no-store", ...init?.headers },
  });
}

function toResponse(error: unknown, request: Request): Response {
  if (error instanceof ApiError) {
    const retryAfter = error.details.retryAfter;
    return json(
      { error: { code: error.code, message: error.message, ...error.details } },
      {
        status: error.status,
        headers: typeof retryAfter === "number" ? { "Retry-After": String(retryAfter) } : {},
      },
    );
  }
  // Only the route and the error are logged. Request bodies can hold resume text.
  console.error(`[api] ${request.method} ${new URL(request.url).pathname} failed:`, describe(error));
  return json(
    { error: { code: "server_error", message: "Something went wrong on our side. Please try again." } },
    { status: 500 },
  );
}

/** Database errors carry query parameters, which can include resume text. Keep them out of logs. */
function describe(error: unknown): string {
  if (!(error instanceof Error)) return "unknown error";
  const cause = error.cause instanceof Error ? error.cause : null;
  if (cause) {
    const code = "code" in cause ? ` (${String(cause.code)})` : "";
    return `${error.name}: ${cause.message}${code}`;
  }
  return error.stack ?? `${error.name}: ${error.message}`;
}

/** Cookies are SameSite, this is the second line of defence against cross-site requests. */
function assertSameOrigin(request: Request): void {
  if (request.method === "GET" || request.method === "HEAD") return;
  const origin = request.headers.get("origin");
  const site = request.headers.get("sec-fetch-site");
  const allowed = origin
    ? URL.canParse(origin) && isAllowedHost(new URL(origin).host)
    : site === "same-origin";
  if (!allowed) throw new ApiError(403, "forbidden_origin", "This request was blocked.");
}

export async function readJson<T extends z.ZodType>(
  request: Request,
  schema: T,
  maxBytes = DEFAULT_BODY_LIMIT,
): Promise<z.output<T>> {
  const tooLarge = () => new ApiError(413, "too_large", "That is too much text to send at once.");
  if (Number(request.headers.get("content-length") ?? 0) > maxBytes) throw tooLarge();

  const chunks: Uint8Array[] = [];
  let size = 0;
  if (request.body) {
    for await (const chunk of request.body as unknown as AsyncIterable<Uint8Array>) {
      size += chunk.byteLength;
      if (size > maxBytes) throw tooLarge();
      chunks.push(chunk);
    }
  }

  let body: unknown;
  try {
    body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new ApiError(400, "invalid_json", "The request could not be read.");
  }

  const result = schema.safeParse(body);
  if (!result.success) {
    const issue = result.error.issues[0];
    throw new ApiError(400, "invalid_input", issue?.message ?? "Some fields are not valid.", {
      field: issue?.path.join(".") ?? "",
    });
  }
  return result.data;
}

export function isUuid(value: string): boolean {
  return z.uuid().safeParse(value).success;
}

export function parseId(value: string, what: string): string {
  if (!isUuid(value)) throw new ApiError(404, "not_found", `This ${what} does not exist.`);
  return value.toLowerCase();
}

interface RouteContext<P> {
  params: Promise<P>;
}

export function publicRoute<P = Record<string, never>>(
  handler: (args: { request: Request; params: P }) => Promise<Response>,
) {
  return async (request: Request, context: RouteContext<P>): Promise<Response> => {
    try {
      assertSameOrigin(request);
      return await handler({ request, params: await context.params });
    } catch (error) {
      return toResponse(error, request);
    }
  };
}

/** Wraps a handler that needs a signed-in user. */
export function userRoute<P = Record<string, never>>(
  handler: (args: { request: Request; params: P; user: SessionUser }) => Promise<Response>,
) {
  return publicRoute<P>(async ({ request, params }) => {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) throw new ApiError(401, "unauthenticated", "Your session has ended. Log in again.");
    return handler({ request, params, user: session.user });
  });
}
