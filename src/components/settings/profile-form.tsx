"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { toast } from "@/components/ui/toast";
import { api, errorMessage } from "@/lib/api-client";
import { authClient } from "@/lib/auth-client";
import type { Profile } from "@/lib/profile";

export function ProfileForm({ name, email, profile }: { name: string; email: string; profile: Profile }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (key: string) => String(form.get(key) ?? "");
    const nextName = value("name").trim();
    if (!nextName) {
      setError("Enter your name.");
      return;
    }
    setPending(true);
    setError(null);
    try {
      await api("/api/profile", {
        method: "PUT",
        body: {
          headline: value("headline"),
          phone: value("phone"),
          location: value("location"),
          website: value("website"),
          linkedin: value("linkedin"),
          github: value("github"),
        },
      });
      if (nextName !== name) {
        const result = await authClient.updateUser({ name: nextName });
        if (result.error) {
          setError("Your contact details were saved, but your name was not. Please try again.");
          return;
        }
      }
      toast("Profile saved.");
      router.refresh();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setPending(false);
    }
  }

  return (
    <form method="post" onSubmit={submit} className="flex flex-col gap-5">
      {error && <Notice tone="danger">{error}</Notice>}
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label="Full name"
          name="name"
          defaultValue={name}
          maxLength={100}
          autoComplete="name"
          required
        />
        <TextField
          label="Email"
          value={email}
          readOnly
          disabled
          hint="Used to log in. It cannot be changed here."
        />
        <TextField
          label="Job title"
          name="headline"
          defaultValue={profile.headline}
          maxLength={120}
          autoComplete="organization-title"
        />
        <TextField
          label="Phone"
          name="phone"
          type="tel"
          defaultValue={profile.phone}
          maxLength={40}
          autoComplete="tel"
        />
        <TextField
          label="Location"
          name="location"
          defaultValue={profile.location}
          maxLength={120}
          placeholder="City, State"
        />
        <TextField
          label="Website"
          name="website"
          defaultValue={profile.website}
          maxLength={300}
          autoCapitalize="none"
        />
        <TextField
          label="LinkedIn"
          name="linkedin"
          defaultValue={profile.linkedin}
          maxLength={300}
          autoCapitalize="none"
        />
        <TextField
          label="GitHub"
          name="github"
          defaultValue={profile.github}
          maxLength={300}
          autoCapitalize="none"
        />
      </div>
      <Button type="submit" pending={pending} className="w-full sm:w-auto sm:self-start">
        Save profile
      </Button>
    </form>
  );
}
