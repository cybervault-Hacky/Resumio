"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Copy, Download, Ellipsis, Eye, Pencil, ScanSearch, Trash2 } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Menu, menuItemClass } from "@/components/ui/menu";
import { toast } from "@/components/ui/toast";
import { api, errorMessage } from "@/lib/api-client";
import { cn } from "@/lib/cn";
import { clearDraft } from "@/lib/drafts";
import { useDownload } from "./use-download";

export function ResumeActions({ id, title }: { id: string; title: string }) {
  const router = useRouter();
  const isPreviewPage = usePathname() === `/dashboard/resumes/${id}`;
  const [confirming, setConfirming] = useState(false);
  const [duplicating, setDuplicating] = useState(false);
  const { download, pending: downloading } = useDownload();

  async function duplicate() {
    setDuplicating(true);
    try {
      await api(`/api/resumes/${id}/duplicate`, { method: "POST" });
      toast("Resume duplicated.");
      router.refresh();
    } catch (error) {
      toast(errorMessage(error), "danger");
    } finally {
      setDuplicating(false);
    }
  }

  async function remove() {
    await api(`/api/resumes/${id}`, { method: "DELETE" });
    clearDraft(id);
    toast("Resume deleted.");
    if (isPreviewPage) router.replace("/dashboard/resumes");
    else router.refresh();
  }

  return (
    <div className="flex items-center gap-1.5">
      <Link href={`/editor/${id}`} className={buttonClass("secondary", "sm", "flex-1")}>
        <Pencil className="size-4" aria-hidden="true" />
        Edit
      </Link>
      <button
        type="button"
        onClick={() => download(`/api/resumes/${id}/pdf`)}
        disabled={downloading}
        className={buttonClass("secondary", "sm", "flex-1")}
      >
        <Download className="size-4" aria-hidden="true" />
        {downloading ? "Preparing" : "PDF"}
      </button>
      <Menu
        label={`More actions for ${title}`}
        trigger={<Ellipsis className="size-5" aria-hidden="true" />}
        triggerClassName="inline-flex size-9 items-center justify-center rounded-lg text-muted hover:bg-ink/5 hover:text-ink"
      >
        {(close) => (
          <>
            {!isPreviewPage && (
              <Link href={`/dashboard/resumes/${id}`} className={menuItemClass}>
                <Eye className="size-4 text-muted" aria-hidden="true" />
                Preview
              </Link>
            )}
            <Link href={`/dashboard/ats?resume=${id}`} className={menuItemClass}>
              <ScanSearch className="size-4 text-muted" aria-hidden="true" />
              ATS check
            </Link>
            <button
              type="button"
              className={menuItemClass}
              disabled={duplicating}
              onClick={() => {
                close();
                void duplicate();
              }}
            >
              <Copy className="size-4 text-muted" aria-hidden="true" />
              Duplicate
            </button>
            <button
              type="button"
              className={cn(menuItemClass, "text-danger")}
              onClick={() => {
                close();
                setConfirming(true);
              }}
            >
              <Trash2 className="size-4" aria-hidden="true" />
              Delete
            </button>
          </>
        )}
      </Menu>
      <ConfirmDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        title="Delete this resume?"
        confirmLabel="Delete resume"
        onConfirm={remove}
      >
        <strong className="font-semibold break-words text-ink">{title}</strong> will be deleted for good.
        This cannot be undone.
      </ConfirmDialog>
    </div>
  );
}
