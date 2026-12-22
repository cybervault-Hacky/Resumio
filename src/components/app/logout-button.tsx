"use client";

import { useState } from "react";
import { LogOut } from "lucide-react";
import { toast } from "@/components/ui/toast";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/cn";
import { clearAllDrafts } from "@/lib/drafts";
import { loadPage } from "@/lib/load-page";

export function LogoutButton({ className }: { className?: string }) {
  const [pending, setPending] = useState(false);

  async function logout() {
    setPending(true);
    const { error } = await authClient.signOut();
    if (error) {
      setPending(false);
      toast("You could not be logged out. Check your connection and try again.", "danger");
      return;
    }
    clearAllDrafts();
    loadPage("/login");
  }

  return (
    <button
      type="button"
      onClick={logout}
      disabled={pending}
      className={cn(
        "flex h-11 w-full items-center gap-3 rounded-lg px-3 text-[0.9375rem] font-medium text-muted hover:bg-canvas hover:text-ink disabled:opacity-55",
        className,
      )}
    >
      <LogOut className="size-5" aria-hidden="true" />
      Log out
    </button>
  );
}
