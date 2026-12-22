import { PAGE, type Page } from "@/lib/resume/layout";
import { cn } from "@/lib/cn";

const round = (value: number) => Math.round(value * 100) / 100;

interface PageSvgProps {
  page: Page;
  /** Describes the page to screen readers. Omit when nearby text already does. */
  label?: string;
  className?: string;
}

/** Draws one laid-out A4 page. Works on the server and in the browser. */
export function PageSvg({ page, label, className }: PageSvgProps) {
  return (
    <svg
      viewBox={`0 0 ${PAGE.width} ${PAGE.height}`}
      className={cn("block h-auto w-full bg-white", className)}
      style={{ fontVariantLigatures: "none", fontKerning: "normal", textRendering: "geometricPrecision" }}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    >
      {page.blocks.map((block) =>
        block.items.map((item, i) =>
          item.kind === "rule" ? (
            <rect
              key={`${block.id}-${i}`}
              x={round(item.x)}
              y={round(item.y)}
              width={round(item.width)}
              height={item.height}
              fill={item.color}
            />
          ) : (
            <text
              key={`${block.id}-${i}`}
              x={round(item.x)}
              y={round(item.y)}
              fontFamily={item.style.font}
              fontSize={round(item.style.size)}
              letterSpacing={item.style.tracking || undefined}
              fill={item.style.color}
              xmlSpace="preserve"
            >
              {item.text}
            </text>
          ),
        ),
      )}
    </svg>
  );
}
