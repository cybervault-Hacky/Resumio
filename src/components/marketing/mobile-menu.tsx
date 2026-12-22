"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { Menu } from "lucide-react";
import { Logo } from "@/components/logo";
import { ButtonLink, IconButton } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { CREATE_RESUME_HREF, NAV_LINKS } from "./links";

export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <IconButton label="Open menu" onClick={() => setOpen(true)} className="-mr-2 md:hidden">
        <Menu className="size-6" aria-hidden="true" />
      </IconButton>
      <Drawer open={open} onClose={close} label="Menu" header={<Logo />}>
        <nav className="flex flex-col">
          {[...NAV_LINKS, { href: "/contact", label: "Contact" }].map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-3 text-lg font-medium hover:bg-canvas"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-2 pt-6">
          <ButtonLink href="/login" variant="secondary">
            Log in
          </ButtonLink>
          <ButtonLink href={CREATE_RESUME_HREF}>Create Resume</ButtonLink>
        </div>
      </Drawer>
    </>
  );
}
