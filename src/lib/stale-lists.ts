"use client";

/**
 * The browser's Back button shows the dashboard as it was before editing. The editors set
 * this flag when they save, and the dashboard refreshes itself when it finds it set.
 */
let stale = false;

export function markListsStale(): void {
  stale = true;
}

export function takeListsStale(): boolean {
  const value = stale;
  stale = false;
  return value;
}
