// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, type ComponentProps } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MobileMenu } from "@/components/marketing/mobile-menu";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const navigation = vi.hoisted(() => ({ pathname: "/pricing" }));

vi.mock("next/navigation", () => ({
  usePathname: () => navigation.pathname,
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: ComponentProps<"a">) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

let container: HTMLDivElement;
let root: Root;

function render() {
  act(() => {
    root.render(<MobileMenu />);
  });
}

function trigger() {
  const button = document.querySelector<HTMLButtonElement>('button[aria-label="Open menu"]');
  expect(button).not.toBeNull();
  return button!;
}

function panel() {
  const dialog = document.querySelector<HTMLDivElement>('[role="dialog"]');
  expect(dialog).not.toBeNull();
  return dialog!;
}

function openMenu() {
  act(() => {
    trigger().click();
  });
}

function keydown(key: string, init: KeyboardEventInit = {}) {
  act(() => {
    document.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init }));
  });
}

beforeEach(() => {
  navigation.pathname = "/pricing";
  document.body.style.overflow = "";
  document.body.style.paddingRight = "";
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => {
    root.unmount();
  });
  container.remove();
});

describe("MobileMenu", () => {
  it("starts closed: collapsed trigger, inert panel, links hidden but in the DOM", () => {
    render();
    expect(trigger().getAttribute("aria-expanded")).toBe("false");
    expect(trigger().getAttribute("aria-controls")).toBe(panel().id);
    expect(panel().parentElement?.hasAttribute("inert")).toBe(true);
    // The links are server-rendered text, just waiting behind the inert wrapper.
    const pricing = Array.from(panel().querySelectorAll("a")).find((a) => a.textContent === "Pricing");
    expect(pricing).toBeDefined();
    expect(pricing!.className).toContain("opacity-0");
  });

  it("opens on the trigger: aria-expanded, focus into the dialog, background scroll locked", () => {
    render();
    openMenu();
    expect(trigger().getAttribute("aria-expanded")).toBe("true");
    expect(panel().parentElement?.hasAttribute("inert")).toBe(false);
    expect(document.activeElement).toBe(panel());
    expect(document.body.style.overflow).toBe("hidden");
  });

  it("marks the current page with aria-current and a highlight pill", () => {
    render();
    openMenu();
    const current = panel().querySelector('[aria-current="page"]');
    expect(current?.textContent).toBe("Pricing");
    const pill = panel().querySelector("nav > span");
    // The style attribute is normalised by the CSSOM (calc(100% / 5) -> calc(20%)).
    expect(pill?.getAttribute("style")).toMatch(/height:.*20%/);
    expect(pill?.getAttribute("style")).toContain("translateY(200%)");
  });

  it("closes on Escape, unlocks scrolling and returns focus to the trigger", () => {
    render();
    openMenu();
    keydown("Escape");
    expect(trigger().getAttribute("aria-expanded")).toBe("false");
    expect(document.body.style.overflow).toBe("");
    expect(document.activeElement).toBe(trigger());
  });

  it("closes when the overlay is clicked, but not when the panel itself is clicked", () => {
    render();
    openMenu();
    const overlay = panel().parentElement!.firstElementChild as HTMLElement;
    act(() => {
      overlay.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    });
    expect(trigger().getAttribute("aria-expanded")).toBe("false");

    openMenu();
    act(() => {
      panel().dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    });
    expect(trigger().getAttribute("aria-expanded")).toBe("true");
    keydown("Escape");
  });

  it("keeps Tab inside the dialog, wrapping at both ends", () => {
    render();
    openMenu();
    const items = panel().querySelectorAll<HTMLElement>("a[href], button:not([disabled])");
    const first = items[0]!;
    const last = items[items.length - 1]!;
    act(() => {
      last.focus();
    });
    keydown("Tab");
    expect(document.activeElement).toBe(first);
    act(() => {
      first.focus();
    });
    keydown("Tab", { shiftKey: true });
    expect(document.activeElement).toBe(last);
  });

  it("closes after choosing a navigation link", () => {
    render();
    openMenu();
    const pricing = Array.from(panel().querySelectorAll("a")).find((a) => a.textContent === "Pricing")!;
    // Stop jsdom from attempting a real navigation; the click still bubbles.
    const blockNavigation = (event: Event) => event.preventDefault();
    document.addEventListener("click", blockNavigation, true);
    act(() => {
      pricing.click();
    });
    document.removeEventListener("click", blockNavigation, true);
    expect(trigger().getAttribute("aria-expanded")).toBe("false");
  });

  it("closes itself when the page changes", () => {
    render();
    openMenu();
    navigation.pathname = "/about";
    render();
    expect(trigger().getAttribute("aria-expanded")).toBe("false");
    expect(document.body.style.overflow).toBe("");
  });

  it("restores scrolling if it is unmounted while open", () => {
    render();
    openMenu();
    expect(document.body.style.overflow).toBe("hidden");
    act(() => {
      root.unmount();
    });
    expect(document.body.style.overflow).toBe("");
    // Recreate a root so afterEach's unmount is harmless.
    root = createRoot(container);
  });
});
