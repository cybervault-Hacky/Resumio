import { ApiError } from "@/lib/api-error";
import { handleWebhook } from "@/lib/billing/service";

/**
 * Razorpay calls this directly, so it has no browser origin to match: the signature over
 * the raw body is the authentication. Answered with plain statuses, as webhooks expect.
 */
export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    await handleWebhook(rawBody, request.headers);
    return Response.json({ ok: true });
  } catch (error) {
    if (error instanceof ApiError) {
      return Response.json({ error: { code: error.code, message: error.message } }, { status: error.status });
    }
    console.error("[billing] webhook failed");
    return Response.json({ error: { code: "webhook_failed" } }, { status: 500 });
  }
}
