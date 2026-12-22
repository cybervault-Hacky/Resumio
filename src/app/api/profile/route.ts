import { json, readJson, userRoute } from "@/lib/api";
import { profileSchema, saveProfile } from "@/lib/profile";

export const PUT = userRoute(async ({ request, user }) => {
  await saveProfile(user.id, await readJson(request, profileSchema, 8 * 1024));
  return json({ ok: true });
});
