"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { authClient } from "@/lib/auth-client";
import { loadPage } from "@/lib/load-page";
import { authErrorMessage } from "./auth-error";
import { PasswordField } from "./password-field";

export function SignupForm({ returnTo }: { returnTo: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    const { error: failure } = await authClient.signUp.email({
      name: String(form.get("name")).trim(),
      email: String(form.get("email")).trim(),
      password: String(form.get("password")),
    });
    if (failure) {
      setError(authErrorMessage(failure));
      setPending(false);
      return;
    }
    loadPage(returnTo);
  }

  return (
    <form method="post" onSubmit={submit} className="flex flex-col gap-5">
      {error && <Notice tone="danger">{error}</Notice>}
      <TextField label="Full name" name="name" autoComplete="name" maxLength={100} required />
      <TextField label="Email" name="email" type="email" autoComplete="email" required />
      <PasswordField
        label="Password"
        name="password"
        autoComplete="new-password"
        hint="At least 8 characters."
      />
      <Button type="submit" pending={pending} className="w-full">
        Create account
      </Button>
      <p className="text-sm leading-relaxed text-muted">
        By creating an account you confirm that you are 18 or older and agree to the{" "}
        <Link href="/terms" className="text-ink underline underline-offset-2">
          Terms
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className="text-ink underline underline-offset-2">
          Privacy Policy
        </Link>
        .
      </p>
    </form>
  );
}
