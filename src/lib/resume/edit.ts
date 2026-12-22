import { createItem, createSection } from "./defaults";
import {
  MAX_CUSTOM_SECTIONS,
  SECTION_TYPES,
  type ItemOf,
  type ListSectionType,
  type ResumeDocument,
  type Section,
  type SectionType,
} from "./schema";

/** Changes to a resume. Each one returns a new document and leaves the rest untouched. */

export type ListSection = Extract<Section, { content: { items: unknown[] } }>;
export type AnyItem = ItemOf<ListSectionType>;

export function isListSection(section: Section): section is ListSection {
  return "items" in section.content;
}

function move<T>(list: T[], from: number, by: number, lowest = 0): T[] {
  const to = from + by;
  if (from < lowest || to < lowest || to >= list.length) return list;
  const next = [...list];
  const [entry] = next.splice(from, 1);
  next.splice(to, 0, entry!);
  return next;
}

export function editSection(
  document: ResumeDocument,
  id: string,
  edit: (section: Section) => Section,
): ResumeDocument {
  return {
    ...document,
    sections: document.sections.map((section) => (section.id === id ? edit(section) : section)),
  };
}

function editItems(
  document: ResumeDocument,
  sectionId: string,
  edit: (items: AnyItem[]) => AnyItem[],
): ResumeDocument {
  return editSection(document, sectionId, (section) =>
    isListSection(section)
      ? ({ ...section, content: { items: edit(section.content.items) } } as Section)
      : section,
  );
}

/** Personal information always stays first. */
export function moveSection(document: ResumeDocument, id: string, by: number): ResumeDocument {
  const index = document.sections.findIndex((section) => section.id === id);
  return { ...document, sections: move(document.sections, index, by, 1) };
}

export function removeSection(document: ResumeDocument, id: string): ResumeDocument {
  return { ...document, sections: document.sections.filter((section) => section.id !== id) };
}

/** Puts back a section that was just removed, unless one of that kind has been added since. */
export function restoreSection(document: ResumeDocument, section: Section, index: number): ResumeDocument {
  if (!canAddSection(document, section.type)) return document;
  const sections = [...document.sections];
  sections.splice(Math.max(1, Math.min(index, sections.length)), 0, section);
  return { ...document, sections };
}

export function canAddSection(document: ResumeDocument, type: SectionType): boolean {
  const used = document.sections.filter((section) => section.type === type).length;
  return used < (type === "custom" ? MAX_CUSTOM_SECTIONS : 1);
}

export function addableSections(document: ResumeDocument): SectionType[] {
  return SECTION_TYPES.filter((type) => canAddSection(document, type));
}

export function addSection(
  document: ResumeDocument,
  type: SectionType,
): { document: ResumeDocument; section: Section } {
  const section = createSection(type) as Section;
  return { document: { ...document, sections: [...document.sections, section] }, section };
}

export function addItem(
  document: ResumeDocument,
  section: ListSection,
): { document: ResumeDocument; item: AnyItem } {
  const item = createItem(section.type) as AnyItem;
  return { document: editItems(document, section.id, (items) => [...items, item]), item };
}

export function editItem(
  document: ResumeDocument,
  sectionId: string,
  itemId: string,
  patch: Partial<Record<string, string | boolean>>,
): ResumeDocument {
  return editItems(document, sectionId, (items) =>
    items.map((item) => (item.id === itemId ? ({ ...item, ...patch } as AnyItem) : item)),
  );
}

export function moveItem(document: ResumeDocument, sectionId: string, itemId: string, by: number) {
  return editItems(document, sectionId, (items) =>
    move(
      items,
      items.findIndex((item) => item.id === itemId),
      by,
    ),
  );
}

export function removeItem(document: ResumeDocument, sectionId: string, itemId: string): ResumeDocument {
  return editItems(document, sectionId, (items) => items.filter((item) => item.id !== itemId));
}

export function restoreItem(
  document: ResumeDocument,
  sectionId: string,
  item: AnyItem,
  index: number,
): ResumeDocument {
  return editItems(document, sectionId, (items) => {
    if (items.some((existing) => existing.id === item.id)) return items;
    const next = [...items];
    next.splice(Math.min(index, next.length), 0, item);
    return next;
  });
}
