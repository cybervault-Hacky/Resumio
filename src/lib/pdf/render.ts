import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import PDFDocument from "pdfkit";
import { PAGE, type Page } from "@/lib/resume/layout";
import type { Block, Item, TextItem } from "@/lib/resume/layout/flow";
import { PDF_FONT_FEATURES, type FontKey } from "@/lib/resume/layout/fonts";

const FONT_FOLDER = path.join(process.cwd(), "assets/fonts");
const fonts = new Map<FontKey, Promise<Buffer>>();

function loadFont(key: FontKey): Promise<Buffer> {
  let font = fonts.get(key);
  if (!font) {
    font = readFile(path.join(FONT_FOLDER, `${key}.ttf`));
    font.catch(() => fonts.delete(key));
    fonts.set(key, font);
  }
  return font;
}

type Pdf = InstanceType<typeof PDFDocument>;
type Structure = PDFKit.PDFStructureElement;

const STRUCTURE = { h1: "H1", h2: "H2", h3: "H3", p: "P", li: "LBody" } as const;

function drawText(pdf: Pdf, item: TextItem): void {
  const { font, size, color, tracking } = item.style;
  const options = {
    lineBreak: false,
    baseline: "alphabetic",
    characterSpacing: tracking ?? 0,
    // pdfkit accepts an object here, which its types do not know about.
    features: PDF_FONT_FEATURES as unknown as PDFKit.Mixins.OpenTypeFeatures[],
  } as const;
  pdf.font(font).fontSize(size).fillColor(color).text(item.text, item.x, item.y, options);
}

/** Draws neighbouring items of one block, giving links their own clickable, tagged area. */
function drawItems(pdf: Pdf, parent: Structure, items: Item[]): void {
  let plain: TextItem[] = [];
  const flush = () => {
    const batch = plain;
    plain = [];
    if (batch.length > 0) parent.add(() => batch.forEach((item) => drawText(pdf, item)));
  };
  for (const item of items) {
    if (item.kind === "rule") {
      flush();
      // Lines are decoration, so screen readers skip them.
      pdf.markContent("Artifact", { type: "Layout" });
      pdf.rect(item.x, item.y, item.width, item.height).fill(item.color);
      pdf.endMarkedContent();
    } else if (item.href) {
      flush();
      const link = pdf.struct("Link");
      parent.add(link);
      link.add(() => drawText(pdf, item));
      const { size } = item.style;
      const annotation = { structParent: link, Contents: new String(item.href) };
      pdf.link(
        item.x,
        item.y - size,
        item.width,
        size * 1.3,
        item.href,
        annotation as unknown as PDFKit.Mixins.AnnotationOption,
      );
      link.end();
    } else {
      plain.push(item);
    }
  }
  flush();
}

/** Adds the pages with headings, paragraphs and lists marked as such. */
function drawPages(pdf: Pdf, pages: Page[]): void {
  const root = pdf.struct("Document");
  pdf.addStructure(root);

  let list: Structure | null = null;
  let entry: Structure | null = null;
  let element: Structure | null = null;
  let blockId = -1;
  const endBlock = () => {
    element?.end();
    entry?.end();
    element = entry = null;
  };
  const endList = () => {
    list?.end();
    list = null;
  };

  const openBlock = (block: Block): Structure => {
    // A block that was cut by a page break continues in the element it started in.
    if (block.id === blockId && element) return element;
    endBlock();
    blockId = block.id;
    if (block.tag === "li") {
      if (!list) {
        list = pdf.struct("L");
        root.add(list);
      }
      entry = pdf.struct("LI");
      list.add(entry);
      element = pdf.struct(STRUCTURE.li);
      entry.add(element);
    } else {
      endList();
      element = pdf.struct(STRUCTURE[block.tag]);
      root.add(element);
    }
    return element;
  };

  for (const page of pages) {
    pdf.addPage();
    for (const block of page.blocks) drawItems(pdf, openBlock(block), block.items);
  }
  endBlock();
  endList();
  root.end();
}

export interface PdfDetails {
  title: string;
  author: string;
}

/** Draws laid-out pages as real text, at the same positions as the preview. */
export async function renderPdf(
  pages: Page[],
  { title, author }: PdfDetails,
): Promise<Uint8Array<ArrayBuffer>> {
  const used = new Set<FontKey>();
  for (const page of pages) {
    for (const { items } of page.blocks)
      for (const item of items) if (item.kind === "text") used.add(item.style.font);
  }
  const files = await Promise.all([...used].map(async (key) => [key, await loadFont(key)] as const));

  const pdf = new PDFDocument({
    size: [PAGE.width, PAGE.height],
    margin: 0,
    autoFirstPage: false,
    pdfVersion: "1.7",
    tagged: true,
    displayTitle: true,
    lang: "en-IN",
    info: { Title: title, Author: author, Creator: "Resumio" },
    // The default font would be loaded from disk without ever being used.
    font: null as unknown as string,
  });
  const chunks: Buffer[] = [];
  const finished = new Promise<void>((resolve, reject) => {
    pdf.on("data", (chunk: Buffer) => chunks.push(chunk));
    pdf.on("end", resolve);
    pdf.on("error", reject);
  });
  for (const [key, file] of files) pdf.registerFont(key, file);
  drawPages(pdf, pages);
  pdf.end();
  await finished;
  return Uint8Array.from(Buffer.concat(chunks));
}
