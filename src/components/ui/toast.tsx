"use client";

import { useSyncExternalStore } from "react";
import { CircleAlert, CircleCheck, X } from "lucide-react";

interface ToastAction {
  label: string;
  run: () => void;
}

interface Toast {
  id: number;
  message: string;
  tone: "success" | "danger";
  action?: ToastAction;
}

let toasts: Toast[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const EMPTY: Toast[] = [];

function update(next: Toast[]) {
  toasts = next;
  for (const listener of listeners) listener();
}

function dismiss(id: number) {
  update(toasts.filter((toast) => toast.id !== id));
}

/** Confirms something that finished. Errors that need action belong next to the control instead. */
export function toast(message: string, tone: Toast["tone"] = "success", action?: ToastAction) {
  const id = nextId++;
  update([...toasts.slice(-2), { id, message, tone, action }]);
  setTimeout(() => dismiss(id), tone === "danger" || action ? 8000 : 4000);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function Toaster() {
  const items = useSyncExternalStore(
    subscribe,
    () => toasts,
    () => EMPTY,
  );
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-center gap-2 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:items-end"
    >
      {items.map((item) => (
        <div
          key={item.id}
          className="pointer-events-auto flex max-w-sm items-center gap-2.5 rounded-lg bg-ink py-2 pr-2 pl-3.5 text-sm text-white shadow-raised"
        >
          {item.tone === "success" ? (
            <CircleCheck className="size-4.5 shrink-0 text-[#6fdcae]" aria-hidden="true" />
          ) : (
            <CircleAlert className="size-4.5 shrink-0 text-[#ff9d94]" aria-hidden="true" />
          )}
          <span className="min-w-0">{item.message}</span>
          {item.action && (
            <button
              type="button"
              onClick={() => {
                item.action?.run();
                dismiss(item.id);
              }}
              className="h-8 shrink-0 rounded-md px-2.5 font-semibold underline underline-offset-4 hover:bg-white/10"
            >
              {item.action.label}
            </button>
          )}
          <button
            type="button"
            onClick={() => dismiss(item.id)}
            aria-label="Dismiss"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-white/70 hover:bg-white/10 hover:text-white"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}
