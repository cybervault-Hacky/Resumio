"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { TextAreaField, TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { api, ApiClientError, errorMessage } from "@/lib/api-client";

export function ContactForm() {
  const [state, setState] = useState<"idle" | "pending" | "sent">("idle");
  const [error, setError] = useState<{ field: string; message: string } | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setState("pending");
    setError(null);
    try {
      await api("/api/contact", { body: Object.fromEntries(form) });
      setState("sent");
    } catch (cause) {
      const field = cause instanceof ApiClientError ? String(cause.details.field ?? "") : "";
      setError({ field, message: errorMessage(cause) });
      setState("idle");
    }
  }

  if (state === "sent") {
    return (
      <Notice tone="success">Thank you. Your message has been received and we will reply by email.</Notice>
    );
  }

  const fieldError = (name: string) => (error?.field === name ? error.message : null);
  return (
    <form method="post" onSubmit={submit} className="flex flex-col gap-5">
      {error && !["name", "email", "message"].includes(error.field) && (
        <Notice tone="danger">{error.message}</Notice>
      )}
      <TextField
        label="Name"
        name="name"
        autoComplete="name"
        maxLength={100}
        required
        error={fieldError("name")}
      />
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
        error={fieldError("email")}
      />
      <TextAreaField
        label="Message"
        name="message"
        rows={6}
        maxLength={4000}
        required
        error={fieldError("message")}
      />
      <div className="hidden" aria-hidden="true">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <Button type="submit" pending={state === "pending"} className="self-start">
        Send message
      </Button>
    </form>
  );
}
