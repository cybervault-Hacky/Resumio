import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthHeading } from "@/components/auth/auth-heading";
import { LoginForm } from "@/components/auth/login-form";
import { safeReturnPath } from "@/lib/return-path";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  const returnTo = safeReturnPath(next);
  if (await getSession()) redirect(returnTo);

  return (
    <>
      <AuthHeading title="Log in">
        New to Resumio?{" "}
        <Link
          href={next ? `/signup?next=${encodeURIComponent(returnTo)}` : "/signup"}
          className="font-medium text-primary hover:underline"
        >
          Create an account
        </Link>
      </AuthHeading>
      <LoginForm returnTo={returnTo} />
    </>
  );
}
