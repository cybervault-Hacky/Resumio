export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { assertServerConfig } = await import("@/lib/env");
    assertServerConfig();
  }
}
