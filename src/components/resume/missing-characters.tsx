import { Notice } from "@/components/ui/notice";

/** Says which characters were left out because the fonts of the template do not have them. */
export function MissingCharacters({ characters }: { characters: string[] }) {
  if (characters.length === 0) return null;
  const isOne = characters.length === 1;
  return (
    <Notice tone="warning">
      This template cannot print {isOne ? "this character" : "these characters"}, so{" "}
      {isOne ? "it is" : "they are"} left out:{" "}
      <span className="font-semibold">{characters.slice(0, 20).join(" ")}</span>
      {characters.length > 20 && " and others"}. Resumio prints Latin letters, not Devanagari or other Indian
      scripts.
    </Notice>
  );
}
