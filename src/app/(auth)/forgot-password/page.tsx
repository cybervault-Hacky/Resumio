import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { AuthHeading } from "@/components/auth/auth-heading";
import { ForgotPasswordForm } from "@/components/auth/password-reset-forms";
import { Notice } from "@/components/ui/notice";
import { isEmailConfigured } from "@/lib/email";

export const metadata: Metadata = { title: "Reset your password" };

export default async function ForgotPasswordPage() {
  await connection(); // Email settings are read when the page is requested, not at build time.
  return (
    <>
      <AuthHeading title="Reset your password">
        {isEmailConfigured
          ? "Enter the email you signed up with and we will send you a link."
          : undefined}
      </AuthHeading>
      {isEmailConfigured ? (
        <ForgotPasswordForm />
      ) : (
        <Notice tone="warning">
          Password reset by email is not available right now. Please{" "}
          <Link href="/contact" className="underline underline-offset-2">
            contact us
          </Link>{" "}
          for help with your account.
        </Notice>
      )}
      <p className="mt-6 text-sm">
        <Link href="/login" className="font-medium text-primary hover:underline">
          Back to log in
        </Link>
      </p>
    </>
  );
}
