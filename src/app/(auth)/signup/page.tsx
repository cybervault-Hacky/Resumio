import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthHeading } from "@/components/auth/auth-heading";
import { SignupForm } from "@/components/auth/signup-form";
import { safeReturnPath } from "@/lib/return-path";
import { getSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Create your account",
  description: "Create a free Resumio account and build your first resume.",
};

export default async function SignupPage({ searchParams }: PageProps<"/signup">) {
  const { next } = await searchParams;
  const returnTo = safeReturnPath(next);
  if (await getSession()) redirect(returnTo);

  return (
    <>
      <AuthHeading title="Create your account">
        Already have one?{" "}
        <Link
          href={next ? `/login?next=${encodeURIComponent(returnTo)}` : "/login"}
          className="font-medium text-primary hover:underline"
        >
          Log in
        </Link>
      </AuthHeading>
      <SignupForm returnTo={returnTo} />
    </>
  );
}
