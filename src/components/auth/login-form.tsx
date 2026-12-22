"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage } from "./auth-error";
import { PasswordField } from "./password-field";

export function LoginForm({ returnTo }: { returnTo: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    const { error: failure } = await authClient.signIn.email({
      email: String(form.get("email")).trim(),
      password: String(form.get("password")),
    });
    if (failure) {
      setError(authErrorMessage(failure));
      setPending(false);
      return;
    }
    // A full page load, so nothing rendered for a signed-out visitor is reused.
    window.location.assign(returnTo);
  }

  return (
    // method="post" keeps the password out of the address bar if scripts have not loaded yet.
    <form method="post" onSubmit={submit} className="flex flex-col gap-5">
      {error && <Notice tone="danger">{error}</Notice>}
      <TextField label="Email" name="email" type="email" autoComplete="email" required />
      <PasswordField
        label="Password"
        name="password"
        autoComplete="current-password"
        extra={
          <Link href="/forgot-password" className="font-medium text-primary hover:underline">
            Forgot password?
          </Link>
        }
      />
      <Button type="submit" pending={pending} className="w-full">
        Log in
      </Button>
    </form>
  );
}
