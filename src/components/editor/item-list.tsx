"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, Plus, Trash2 } from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";
import { CheckboxField, TextAreaField, TextField } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import {
  addItem,
  editItem,
  moveItem,
  removeItem,
  restoreItem,
  type AnyItem,
  type ListSection,
} from "@/lib/resume/edit";
import { MAX_ITEMS, type ItemOf, type ListSectionType, type ResumeDocument } from "@/lib/resume/schema";
import { AiButton } from "./ai-button";
import { ITEM_FORMS, type FieldSpec } from "./item-forms";
import { Reorder } from "./reorder";

export type Change = (update: (document: ResumeDocument) => ResumeDocument) => void;

interface ItemFieldsProps {
  section: ListSection;
  item: AnyItem;
  change: Change;
}

function ItemFields({ section, item, change }: ItemFieldsProps) {
  const listId = useId();
  const values = item as unknown as Record<string, string | boolean>;
  const { fields } = ITEM_FORMS[section.type];

  function set(key: string, value: string | boolean) {
    const patch: Record<string, string | boolean> = { [key]: value };
    if (key === "isCurrent" && value) patch.endDate = "";
    change((document) => editItem(document, section.id, item.id, patch));
  }

  function render(field: FieldSpec) {
    const className = cn(field.wide && "sm:col-span-2");
    if (field.kind === "checkbox") {
      return (
        <CheckboxField
          key={field.key}
          label={field.label}
          className={className}
          checked={Boolean(values[field.key])}
          onChange={(event) => set(field.key, event.target.checked)}
        />
      );
    }
    const shared = {
      label: field.label,
      value: String(values[field.key]),
      maxLength: field.maxLength,
      placeholder: field.placeholder,
      hint: field.hint,
      className,
    };
    if (field.kind === "textarea") {
      const { type } = section;
      const hasAi = (type === "experience" || type === "projects") && field.key === "description";
      return (
        <TextAreaField
          key={field.key}
          {...shared}
          action={
            hasAi && (
              <AiButton target={{ kind: type, sectionId: section.id, itemId: item.id }}>
                Write with AI
              </AiButton>
            )
          }
          onChange={(event) => set(field.key, event.target.value)}
        />
      );
    }
    const isEndOfCurrentJob = field.key === "endDate" && values.isCurrent === true;
    return (
      <TextField
        key={field.key}
        {...shared}
        placeholder={isEndOfCurrentJob ? "Present" : field.placeholder}
        disabled={isEndOfCurrentJob}
        list={field.options ? listId : undefined}
        autoCapitalize={field.autoCapitalize}
        autoComplete="off"
        onChange={(event) => set(field.key, event.target.value)}
      />
    );
  }

  const options = fields.find((field) => field.options)?.options;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {fields.map(render)}
      {options && (
        <datalist id={listId}>
          {options.map((option) => (
            <option key={option} value={option} />
          ))}
        </datalist>
      )}
    </div>
  );
}

export function ItemList({ section, change }: { section: ListSection; change: Change }) {
  const { items } = section.content as { items: AnyItem[] };
  const form = ITEM_FORMS[section.type];
  const [open, setOpen] = useState<ReadonlySet<string>>(
    () => new Set(items.length === 1 ? [items[0]!.id] : []),
  );
  const [added, setAdded] = useState<string | null>(null);
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!added) return;
    const element = list.current?.querySelector(`[data-item="${added}"]`);
    element?.querySelector<HTMLElement>("input, textarea")?.focus({ preventScroll: true });
    element?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [added]);

  function toggle(id: string) {
    setOpen((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  function add() {
    let id = "";
    change((document) => {
      const result = addItem(document, section);
      id = result.item.id;
      return result.document;
    });
    setOpen((current) => new Set(current).add(id));
    setAdded(id);
  }

  function remove(item: AnyItem, index: number) {
    change((document) => removeItem(document, section.id, item.id));
    toast("Entry deleted.", "success", {
      label: "Undo",
      run: () => change((document) => restoreItem(document, section.id, item, index)),
    });
  }

  return (
    <div className="flex flex-col gap-3">
      {items.length === 0 && <p className="text-sm leading-relaxed text-muted">{form.empty}</p>}
      <ul ref={list} className="flex flex-col gap-3 empty:hidden">
        {items.map((item, index) => {
          const heading = (form.heading as (item: ItemOf<ListSectionType>) => string)(item);
          const detail = (form.detail as (item: ItemOf<ListSectionType>) => string)(item);
          const name = heading || "New entry";
          const isOpen = open.has(item.id);
          return (
            <li key={item.id} data-item={item.id} className="rounded-lg border border-line">
              <div className="flex items-center pr-1">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => toggle(item.id)}
                  className="flex min-h-13 min-w-0 flex-1 items-center gap-2.5 rounded-lg py-2 pr-2 pl-3 text-left"
                >
                  <ChevronDown
                    className={cn("size-4 shrink-0 text-muted transition-transform", !isOpen && "-rotate-90")}
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <span className={cn("block truncate text-sm font-medium", !heading && "text-muted")}>
                      {name}
                    </span>
                    {detail && <span className="block truncate text-sm text-muted">{detail}</span>}
                  </span>
                </button>
                {items.length > 1 && (
                  <Reorder
                    name={name}
                    isFirst={index === 0}
                    isLast={index === items.length - 1}
                    onMove={(by) => change((document) => moveItem(document, section.id, item.id, by))}
                  />
                )}
                <IconButton label={`Delete ${name}`} onClick={() => remove(item, index)}>
                  <Trash2 className="size-4.5" aria-hidden="true" />
                </IconButton>
              </div>
              {isOpen && (
                <div className="border-t border-line p-4">
                  <ItemFields section={section} item={item} change={change} />
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {items.length < MAX_ITEMS ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            variant="secondary"
            size="sm"
            icon={<Plus className="size-4" aria-hidden="true" />}
            onClick={add}
            className="h-10"
          >
            {form.addLabel}
          </Button>
          {section.type === "skills" && (
            <AiButton target={{ kind: "skills", sectionId: section.id }}>Suggest skills</AiButton>
          )}
        </div>
      ) : (
        <p className="text-sm text-muted">A section can hold up to {MAX_ITEMS} entries.</p>
      )}
    </div>
  );
}
