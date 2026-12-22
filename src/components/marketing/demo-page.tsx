"use client";

import { useDeferredValue, useMemo } from "react";
import { PageSvg } from "@/components/resume/page-svg";
import { layoutResume } from "@/lib/resume/layout";
import { SAMPLE_RESUME } from "@/lib/resume/sample";
import type { ResumeDocument } from "@/lib/resume/schema";
import type { DemoValues } from "./live-demo";

function applyValues(values: DemoValues): ResumeDocument {
  return {
    ...SAMPLE_RESUME,
    templateId: values.templateId,
    sections: SAMPLE_RESUME.sections.map((section) => {
      if (section.type === "personal") {
        const { fullName, headline } = values;
        return { ...section, content: { ...section.content, fullName, headline } };
      }
      if (section.type === "experience") {
        const [latest, ...older] = section.content.items;
        return {
          ...section,
          content: {
            items: [{ ...latest!, role: values.headline, description: values.description }, ...older],
          },
        };
      }
      return section;
    }),
  };
}

export default function DemoPage({ values }: { values: DemoValues }) {
  const deferred = useDeferredValue(values);
  const page = useMemo(() => layoutResume(applyValues(deferred)).pages[0]!, [deferred]);
  return <PageSvg page={page} label="Your changes on the example resume" />;
}
