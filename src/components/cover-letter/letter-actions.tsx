"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download, Pencil, Trash2 } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { api, errorMessage } from "@/lib/api-client";
import { clearDraft } from "@/lib/drafts";
import { useDownload } from "@/components/dashboard/use-download";

export function LetterActions({ id, title }: { id: string; title: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const { download, pending: downloading } = useDownload();

  async function remove() {
    try {
      await api(`/api/cover-letters/${id}`, { method: "DELETE" });
      clearDraft(id);
      toast("Cover letter deleted.");
      router.refresh();
    } catch (error) {
      toast(errorMessage(error), "danger");
    }
  }

  return (
    <div className="flex items-center gap-1.5">
      <Link href={`/editor/cover-letters/${id}`} className={buttonClass("secondary", "sm", "flex-1")}>
        <Pencil className="size-4" aria-hidden="true" />
        Edit
      </Link>
      <button
        type="button"
        onClick={() => download(`/api/cover-letters/${id}/pdf`)}
        disabled={downloading}
        className={buttonClass("secondary", "sm", "flex-1")}
      >
        <Download className="size-4" aria-hidden="true" />
        {downloading ? "Preparing" : "PDF"}
      </button>
      <button
        type="button"
        onClick={() => setConfirming(true)}
        aria-label={`Delete ${title}`}
        className={buttonClass("secondary", "sm", "px-2.5")}
      >
        <Trash2 className="size-4" aria-hidden="true" />
      </button>
      <ConfirmDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        title="Delete this cover letter?"
        confirmLabel="Delete letter"
        onConfirm={remove}
      >
        <strong className="font-semibold break-words text-ink">{title}</strong> will be deleted for good. This
        cannot be undone.
      </ConfirmDialog>
    </div>
  );
}
