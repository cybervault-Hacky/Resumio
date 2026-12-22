const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

export interface ReadDate {
  year: number;
  /** 1 to 12, or null when only the year is given. */
  month: number | null;
  style: "name" | "number" | "year";
}

/** Reads a date the way parsing software does, or returns null when it could not. */
export function readDate(value: string): ReadDate | null {
  const text = value
    .trim()
    .toLowerCase()
    .replace(/^(?:expected|exp\.?|since|from|until|till)\s+/, "")
    .replace(/\s*\((?:expected|exp\.?)\)$/, "");
  const toDate = (year: string, month: string | number | null, style: ReadDate["style"]): ReadDate | null => {
    const y = Number(year);
    const m = month === null ? null : Number(month);
    if (y < 1950 || y > 2100 || (m !== null && (m < 1 || m > 12))) return null;
    return { year: y, month: m, style };
  };

  let match = /^(\d{4})$/.exec(text);
  if (match) return toDate(match[1]!, null, "year");
  match = /^(?:\d{1,2}(?:st|nd|rd|th)?\s+)?([a-z]{3,9})\.?(?:\s+\d{1,2})?[\s,-]+(\d{4})$/.exec(text);
  if (match) {
    const month = MONTHS.indexOf(match[1]!.slice(0, 3));
    const names =
      `january february march april may june july august september october november december sept`.split(" ");
    const isMonth = month >= 0 && (match[1]!.length === 3 || names.includes(match[1]!));
    return isMonth ? toDate(match[2]!, month + 1, "name") : null;
  }
  match = /^(?:\d{1,2}[/.-])?(\d{1,2})[/.-](\d{4})$/.exec(text);
  if (match) return toDate(match[2]!, match[1]!, "number");
  match = /^(\d{4})[/.-](\d{1,2})(?:[/.-]\d{1,2})?$/.exec(text);
  if (match) return toDate(match[1]!, match[2]!, "number");
  return null;
}

/** Positive when `a` is later than `b`. Months are ignored when one of them has none. */
export function compareDates(a: ReadDate | "present", b: ReadDate | "present"): number {
  if (a === "present" || b === "present") return a === b ? 0 : a === "present" ? 1 : -1;
  return a.year - b.year || (a.month && b.month ? a.month - b.month : 0);
}
