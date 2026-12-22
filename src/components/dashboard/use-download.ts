"use client";

import { useState } from "react";
import { toast } from "@/components/ui/toast";
import { apiFile, errorMessage } from "@/lib/api-client";

/** Downloads a generated file and reports problems instead of opening a page with an error. */
export function useDownload() {
  const [pending, setPending] = useState(false);

  async function download(url: string): Promise<void> {
    setPending(true);
    try {
      const { blob, name } = await apiFile(url);
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = name ?? "document.pdf";
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
    } catch (error) {
      toast(errorMessage(error), "danger");
    } finally {
      setPending(false);
    }
  }

  return { download, pending };
}
