import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PageHeader } from "@/components/app/page-header";
import { DeleteAccount } from "@/components/settings/delete-account";
import { PasswordForm } from "@/components/settings/password-form";
import { ProfileForm } from "@/components/settings/profile-form";
import { getEntitlements } from "@/lib/entitlements";
import { getProfile } from "@/lib/profile";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Settings" };

function Group({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <section className="grid gap-5 border-t border-line py-8 first:border-t-0 first:pt-0 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10">
      <div>
        <h2 className="font-semibold">{title}</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">{text}</p>
      </div>
      <div>{children}</div>
    </section>
  );
}

export default async function SettingsPage() {
  const user = await requireUser("/dashboard/settings");
  const [profile, entitlements] = await Promise.all([getProfile(user.id), getEntitlements(user.id)]);
  return (
    <>
      <PageHeader title="Settings" />
      <Group title="Profile" text="New resumes start with these details. Existing resumes are not changed.">
        <ProfileForm name={user.name} email={user.email} profile={profile} />
      </Group>
      <Group title="Password" text="Changing it logs you out on your other devices.">
        <PasswordForm />
      </Group>
      <Group title="Delete account" text="Removes your account and all documents for good.">
        <DeleteAccount hasSubscription={entitlements.subscription?.plan === "pro"} />
      </Group>
    </>
  );
}
