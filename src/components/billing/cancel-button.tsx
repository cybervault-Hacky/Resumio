"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { api, errorMessage } from "@/lib/api-client";

/** Stops the monthly renewal. The month already paid for is kept. */
export function CancelButton({ until }: { until: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  async function cancel() {
    try {
      await api("/api/billing/cancel", { method: "POST" });
      toast("Pro will stop at the end of the month you paid for.");
      router.refresh();
    } catch (error) {
      toast(errorMessage(error), "danger");
    } finally {
      setOpen(false);
    }
  }

  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Cancel Pro
      </Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        title="Cancel Pro?"
        confirmLabel="Cancel Pro"
        onConfirm={cancel}
      >
        You keep Pro until <strong className="font-semibold text-ink">{until}</strong> and are not charged
        again. Your resumes, cover letters and downloads stay exactly as they are.
      </ConfirmDialog>
    </>
  );
}
