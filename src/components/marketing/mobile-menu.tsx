"use client";

import { useCallback, useState, type CSSProperties } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { Logo } from "@/components/logo";
import { ButtonLink, IconButton } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { cn } from "@/lib/cn";
import { CREATE_RESUME_HREF, NAV_LINKS } from "./links";

const LINKS = [...NAV_LINKS, { href: "/contact", label: "Contact" }];

export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const pathname = usePathname();
  const activeIndex = LINKS.findIndex((link) => link.href === pathname);

  return (
    <>
      <IconButton
        label="Open menu"
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={(event) => {
          // Focus stays on the button so the drawer can hand it back on close.
          event.currentTarget.focus();
          setOpen(true);
        }}
        className="-mr-2 md:hidden"
      >
        <Menu className="size-6" aria-hidden="true" />
      </IconButton>
      <Drawer open={open} onClose={close} label="Menu" id="mobile-menu" header={<Logo />}>
        <nav className="relative flex flex-col" aria-label="Main">
          {/* Slides to the current page's row; decorative, aria-current does the announcing. */}
          {activeIndex >= 0 && (
            <span
              aria-hidden="true"
              className="absolute inset-x-0 top-0 z-0 rounded-lg bg-primary-soft transition-transform duration-[350ms] ease-out"
              style={{ height: `calc(100% / ${LINKS.length})`, transform: `translateY(${activeIndex * 100}%)` }}
            />
          )}
          {LINKS.map((link, index) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={close}
              aria-current={index === activeIndex ? "page" : undefined}
              style={{ "--i": index } as CSSProperties}
              className={cn(
                "relative rounded-lg px-3 py-3 text-lg font-medium hover:bg-canvas",
                "motion-safe:transition-[opacity,transform] motion-safe:duration-[450ms] motion-safe:ease-[cubic-bezier(0.32,0.72,0.28,1)]",
                open && "motion-safe:delay-[calc(var(--i)*40ms)]",
                !open && "translate-y-1.5 opacity-0",
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-2 pt-6">
          <ButtonLink href="/login" variant="secondary" onClick={close}>
            Log in
          </ButtonLink>
          <ButtonLink href={CREATE_RESUME_HREF} onClick={close}>
            Create Resume
          </ButtonLink>
        </div>
      </Drawer>
    </>
  );
}
