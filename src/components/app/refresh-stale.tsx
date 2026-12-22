"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { takeListsStale } from "@/lib/stale-lists";

/** Reloads dashboard data after an editor saved something. See `lib/stale-lists`. */
export function RefreshStale() {
  const router = useRouter();
  const pathname = usePathname();
  useEffect(() => {
    if (takeListsStale()) router.refresh();
  }, [pathname, router]);
  return null;
}
