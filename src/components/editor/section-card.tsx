"use client";

import { memo, useState } from "react";
import { ChevronDown, Ellipsis, Eye, EyeOff, PencilLine, Trash2 } from "lucide-react";
import { Menu, menuItemClass } from "@/components/ui/menu";
import { TextAreaField, TextField } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import { SECTION_TITLES } from "@/lib/resume/defaults";
import { editSection, isListSection, moveSection, removeSection, restoreSection } from "@/lib/resume/edit";
import { LIMITS, type Personal, type Section, type SectionOf } from "@/lib/resume/schema";
import { AiButton } from "./ai-button";
import { ItemList, type Change } from "./item-list";
import { Reorder } from "./reorder";

const PERSONAL_FIELDS: {
  key: keyof Personal;
  label: string;
  type?: "email" | "tel";
  autoComplete?: string;
  placeholder?: string;
  isAddress?: boolean;
}[] = [
  { key: "fullName", label: "Full name", autoComplete: "name" },
  { key: "headline", label: "Job title", placeholder: "Final-year B.Tech. student" },
  { key: "email", label: "Email", type: "email", autoComplete: "email", isAddress: true },
  { key: "phone", label: "Phone", type: "tel", autoComplete: "tel" },
  { key: "location", label: "Location", placeholder: "City, State" },
  { key: "linkedin", label: "LinkedIn", placeholder: "linkedin.com/in/you", isAddress: true },
  { key: "github", label: "GitHub", isAddress: true },
  { key: "website", label: "Website or portfolio", isAddress: true },
];

function PersonalFields({ section, change }: { section: SectionOf<"personal">; change: Change }) {
  function set(key: keyof Personal, value: string) {
    change((document) =>
      editSection(document, section.id, (current) =>
        current.type === "personal" ? { ...current, content: { ...current.content, [key]: value } } : current,
      ),
    );
  }
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {PERSONAL_FIELDS.map(({ key, isAddress, ...field }) => (
        <TextField
          key={key}
          {...field}
          value={section.content[key]}
          maxLength={LIMITS.personal[key]}
          autoCapitalize={isAddress ? "none" : undefined}
          spellCheck={isAddress ? false : undefined}
          onChange={(event) => set(key, event.target.value)}
        />
      ))}
    </div>
  );
}

function SummaryFields({ section, change }: { section: SectionOf<"summary">; change: Change }) {
  return (
    <TextAreaField
      label="Summary"
      hint="Two or three sentences: who you are, what you are good at, and what you want next."
      value={section.content.text}
      maxLength={LIMITS.summary}
      action={<AiButton target={{ kind: "summary", sectionId: section.id }}>Write with AI</AiButton>}
      onChange={(event) =>
        change((document) =>
          editSection(document, section.id, (current) =>
            current.type === "summary" ? { ...current, content: { text: event.target.value } } : current,
          ),
        )
      }
    />
  );
}

/** One line that says what is inside a closed section. */
function describe(section: Section): string {
  if (section.type === "personal") return section.content.fullName.trim() || "Not filled in";
  if (section.type === "summary") return section.content.text.trim() || "Not filled in";
  const { length } = section.content.items;
  return length === 0 ? "Not filled in" : `${length} ${length === 1 ? "entry" : "entries"}`;
}

interface SectionCardProps {
  section: Section;
  index: number;
  count: number;
  isOpen: boolean;
  onToggle: (id: string) => void;
  change: Change;
}

export const SectionCard = memo(function SectionCard({
  section,
  index,
  count,
  isOpen,
  onToggle,
  change,
}: SectionCardProps) {
  const [renaming, setRenaming] = useState(false);
  const isPersonal = section.type === "personal";
  const name = isPersonal ? SECTION_TITLES.personal : section.title.trim() || "Untitled section";
  const contentId = `section-${section.id}`;

  function edit(patch: Partial<Pick<Section, "title" | "isVisible">>) {
    change((document) => editSection(document, section.id, (current) => ({ ...current, ...patch })));
  }

  function remove() {
    change((document) => removeSection(document, section.id));
    toast(`${name} deleted.`, "success", {
      label: "Undo",
      run: () => change((document) => restoreSection(document, section, index)),
    });
  }

  return (
    <li data-section={section.id} className="rounded-xl border border-line bg-surface">
      <div className="flex items-center pr-1.5">
        <h2 className="min-w-0 flex-1">
          <button
            type="button"
            aria-expanded={isOpen}
            aria-controls={contentId}
            onClick={() => onToggle(section.id)}
            className="flex min-h-15 w-full items-center gap-3 rounded-xl py-2.5 pr-2 pl-4 text-left"
          >
            <ChevronDown
              className={cn("size-5 shrink-0 text-muted transition-transform", !isOpen && "-rotate-90")}
              aria-hidden="true"
            />
            <span className="min-w-0">
              <span className={cn("block truncate font-semibold", !section.isVisible && "text-muted")}>
                {name}
              </span>
              {!isOpen && (
                <span className="block truncate text-sm font-normal text-muted">
                  {section.isVisible ? describe(section) : "Hidden from the resume"}
                </span>
              )}
            </span>
          </button>
        </h2>
        {!isPersonal && (
          <>
            <Reorder
              name={name}
              isFirst={index === 1}
              isLast={index === count - 1}
              onMove={(by) => change((document) => moveSection(document, section.id, by))}
            />
            <Menu
              label={`More options for ${name}`}
              trigger={<Ellipsis className="size-5" aria-hidden="true" />}
              triggerClassName="inline-flex size-10 items-center justify-center rounded-lg text-muted hover:bg-ink/5 hover:text-ink"
            >
              {(close) => (
                <>
                  <button
                    type="button"
                    className={menuItemClass}
                    onClick={() => {
                      close();
                      setRenaming(true);
                      if (!isOpen) onToggle(section.id);
                    }}
                  >
                    <PencilLine className="size-4 text-muted" aria-hidden="true" />
                    Rename
                  </button>
                  <button
                    type="button"
                    className={menuItemClass}
                    onClick={() => {
                      close();
                      edit({ isVisible: !section.isVisible });
                    }}
                  >
                    {section.isVisible ? (
                      <EyeOff className="size-4 text-muted" aria-hidden="true" />
                    ) : (
                      <Eye className="size-4 text-muted" aria-hidden="true" />
                    )}
                    {section.isVisible ? "Hide from resume" : "Show on resume"}
                  </button>
                  <button
                    type="button"
                    className={cn(menuItemClass, "text-danger")}
                    onClick={() => {
                      close();
                      remove();
                    }}
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                    Delete section
                  </button>
                </>
              )}
            </Menu>
          </>
        )}
      </div>
      {isOpen && (
        <div id={contentId} className="flex flex-col gap-4 border-t border-line p-4">
          {(renaming || section.type === "custom") && !isPersonal && (
            <TextField
              label="Section heading"
              value={section.title}
              maxLength={LIMITS.sectionTitle}
              autoFocus={renaming}
              onChange={(event) => edit({ title: event.target.value })}
              onBlur={() => setRenaming(false)}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.currentTarget.blur();
              }}
            />
          )}
          {!section.isVisible && (
            <p className="text-sm text-muted">This section is hidden, so it is not printed.</p>
          )}
          {section.type === "personal" ? (
            <PersonalFields section={section} change={change} />
          ) : section.type === "summary" ? (
            <SummaryFields section={section} change={change} />
          ) : isListSection(section) ? (
            <ItemList section={section} change={change} />
          ) : null}
        </div>
      )}
    </li>
  );
});
