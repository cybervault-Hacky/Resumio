"use client";

import { useCallback, useState, type ReactNode } from "react";
import { Menu } from "lucide-react";
import { Logo } from "@/components/logo";
import { IconButton } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";

export function MobileNav({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-surface px-4 lg:hidden">
      <Logo href="/dashboard" />
      <IconButton label="Open menu" onClick={() => setOpen(true)} className="-mr-2">
        <Menu className="size-6" aria-hidden="true" />
      </IconButton>
      <Drawer open={open} onClose={close} label="Menu" header={<Logo href="/dashboard" />}>
        {children}
      </Drawer>
    </header>
  );
}
