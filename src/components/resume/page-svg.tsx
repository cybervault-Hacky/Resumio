import { PAGE, type Page } from "@/lib/resume/layout";
import { cn } from "@/lib/cn";

/**
 * Browsers round letter widths to a fraction of a unit. A finer grid keeps the preview in step
 * with the PDF, where a line would otherwise end up to a point further right.
 */
const UNITS_PER_POINT = 10;
const units = (points: number) => Math.round(points * UNITS_PER_POINT * 10) / 10;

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
      viewBox={`0 0 ${units(PAGE.width)} ${units(PAGE.height)}`}
      className={cn("block h-auto w-full bg-white", className)}
      style={{ fontVariantLigatures: "none", fontKerning: "normal", textRendering: "geometricPrecision" }}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    >
      {page.blocks.map((block) =>
        block.items.map((item, i) =>
          item.kind === "rule" ? (
            <rect
              key={`${block.id}-${i}`}
              x={units(item.x)}
              y={units(item.y)}
              width={units(item.width)}
              height={units(item.height)}
              fill={item.color}
            />
          ) : (
            <text
              key={`${block.id}-${i}`}
              x={units(item.x)}
              y={units(item.y)}
              fontFamily={item.style.font}
              fontSize={units(item.style.size)}
              letterSpacing={item.style.tracking ? units(item.style.tracking) : undefined}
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
