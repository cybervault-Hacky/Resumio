"use client";

import { useState, type FormEvent } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage } from "./auth-error";
import { PasswordField } from "./password-field";

export function ForgotPasswordForm() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [requestedFor, setRequestedFor] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email")).trim();
    setPending(true);
    setError(null);
    const { error: failure } = await authClient.requestPasswordReset({
      email,
      redirectTo: "/reset-password",
    });
    setPending(false);
    if (failure) setError(authErrorMessage(failure));
    else setRequestedFor(email);
  }

  if (requestedFor) {
    return (
      <Notice tone="success">
        If <strong className="font-semibold break-all">{requestedFor}</strong> has an account, a reset
        link is on its way. It expires in one hour. Check your spam folder if you do not see it.
      </Notice>
    );
  }

  return (
    <form method="post" onSubmit={submit} className="flex flex-col gap-5">
      {error && <Notice tone="danger">{error}</Notice>}
      <TextField label="Email" name="email" type="email" autoComplete="email" required />
      <Button type="submit" pending={pending} className="w-full">
        Send reset link
      </Button>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const newPassword = String(new FormData(event.currentTarget).get("password"));
    setPending(true);
    setError(null);
    const { error: failure } = await authClient.resetPassword({ newPassword, token });
    setPending(false);
    if (failure) setError(authErrorMessage(failure));
    else setDone(true);
  }

  if (done) {
    return (
      <div className="flex flex-col gap-5">
        <Notice tone="success">
          Your password has been changed. You have been logged out on every device.
        </Notice>
        <ButtonLink href="/login">Log in</ButtonLink>
      </div>
    );
  }

  return (
    <form method="post" onSubmit={submit} className="flex flex-col gap-5">
      {error && <Notice tone="danger">{error}</Notice>}
      <PasswordField
        label="New password"
        name="password"
        autoComplete="new-password"
        hint="At least 8 characters."
      />
      <Button type="submit" pending={pending} className="w-full">
        Change password
      </Button>
    </form>
  );
}
