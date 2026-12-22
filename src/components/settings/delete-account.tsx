"use client";

import { useState, type FormEvent } from "react";
import { PasswordField } from "@/components/auth/password-field";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Notice } from "@/components/ui/notice";
import { api, errorMessage } from "@/lib/api-client";
import { clearAllDrafts } from "@/lib/drafts";
import { loadPage } from "@/lib/load-page";

export function DeleteAccount({ hasSubscription }: { hasSubscription: boolean }) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function close() {
    if (pending) return;
    setOpen(false);
    setError(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = String(new FormData(event.currentTarget).get("password"));
    setPending(true);
    setError(null);
    try {
      await api("/api/account", { method: "DELETE", body: { password } });
      clearAllDrafts();
      loadPage("/");
    } catch (cause) {
      setError(errorMessage(cause));
      setPending(false);
    }
  }

  return (
    <>
      <Button variant="danger" onClick={() => setOpen(true)}>
        Delete account
      </Button>
      <Dialog open={open} onClose={close} title="Delete your account?">
        <form method="post" onSubmit={submit} className="flex flex-col gap-5">
          <p className="leading-relaxed text-muted">
            Your resumes, cover letters, profile and AI usage records will be deleted immediately and cannot
            be recovered.{hasSubscription && " Your Pro subscription will be cancelled."}
          </p>
          {error && <Notice tone="danger">{error}</Notice>}
          <PasswordField
            label="Enter your password to confirm"
            name="password"
            autoComplete="current-password"
          />
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={close} disabled={pending}>
              Keep account
            </Button>
            <Button type="submit" variant="danger" pending={pending}>
              Delete everything
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
