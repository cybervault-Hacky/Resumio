"use client";

import { useState, type FormEvent } from "react";
import { authErrorMessage } from "@/components/auth/auth-error";
import { PasswordField } from "@/components/auth/password-field";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { toast } from "@/components/ui/toast";
import { authClient } from "@/lib/auth-client";

export function PasswordForm() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setPending(true);
    setError(null);
    const result = await authClient.changePassword({
      currentPassword: String(form.get("currentPassword")),
      newPassword: String(form.get("newPassword")),
      revokeOtherSessions: true,
    });
    setPending(false);
    if (result.error) {
      setError(authErrorMessage(result.error));
      return;
    }
    formElement.reset();
    toast("Password changed. Other devices have been logged out.");
  }

  return (
    <form method="post" onSubmit={submit} className="flex max-w-md flex-col gap-5">
      {error && <Notice tone="danger">{error}</Notice>}
      <PasswordField label="Current password" name="currentPassword" autoComplete="current-password" />
      <PasswordField
        label="New password"
        name="newPassword"
        autoComplete="new-password"
        hint="At least 8 characters."
      />
      <Button type="submit" variant="secondary" pending={pending} className="w-full sm:w-auto sm:self-start">
        Change password
      </Button>
    </form>
  );
}
