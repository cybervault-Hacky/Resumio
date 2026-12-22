"use client";

/** A failed API call. The message is always safe to show. */
export class ApiClientError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = "ApiClientError";
  }
}

const OFFLINE = "Could not reach Resumio. Check your connection and try again.";

export function errorMessage(error: unknown): string {
  return error instanceof ApiClientError ? error.message : "Something went wrong. Please try again.";
}

interface Options {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  /** Lets the request finish while the page is closing. Browsers cap these at 64 KB. */
  keepalive?: boolean;
  signal?: AbortSignal;
}

async function send(path: string, options: Options): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: options.method ?? (options.body === undefined ? "GET" : "POST"),
      headers: options.body === undefined ? undefined : { "Content-Type": "application/json" },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      keepalive: options.keepalive,
      signal: options.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiClientError(0, "network", OFFLINE);
  }
  if (response.ok) return response;

  const data = (await response.json().catch(() => null)) as {
    error?: { code?: string; message?: string };
  } | null;
  const { code, message, ...details } = data?.error ?? {};
  throw new ApiClientError(
    response.status,
    code ?? "unknown",
    message ?? "Something went wrong. Please try again.",
    details,
  );
}

export async function api<T>(path: string, options: Options = {}): Promise<T> {
  const response = await send(path, options);
  try {
    return (await response.json()) as T;
  } catch {
    throw new ApiClientError(0, "network", OFFLINE);
  }
}

/** Fetches a generated file together with the name the server gave it. */
export async function apiFile(path: string): Promise<{ blob: Blob; name: string | undefined }> {
  const response = await send(path, {});
  const name = /filename="([^"]+)"/.exec(response.headers.get("Content-Disposition") ?? "")?.[1];
  try {
    return { blob: await response.blob(), name };
  } catch {
    throw new ApiClientError(0, "network", OFFLINE);
  }
}
