import { describe, expect, it } from "vitest";
import {
  REVEAL_DURATION,
  REVEAL_SPREAD,
  REVEAL_START,
  revealWords,
} from "@/components/marketing/scroll-reveal-text";

describe("revealWords", () => {
  it("keeps every word in order, so the paragraph reads exactly as written", () => {
    const text = "Your facts, better worded. A resume has to be true to be useful.";
    expect(revealWords(text).map((entry) => entry.word).join(" ")).toBe(text);
  });

  it("starts the first word at REVEAL_START", () => {
    const [first] = revealWords("One two three");
    expect(first?.start).toBe(`${REVEAL_START}%`);
  });

  it("spaces the words out so the last one always finishes at the same point", () => {
    for (const count of [2, 5, 45, 200]) {
      const words = revealWords(Array.from({ length: count }, () => "word").join(" "));
      const last = words[words.length - 1]!;
      const finish = Number.parseFloat(last.start) + REVEAL_DURATION;
      expect(finish).toBeCloseTo(REVEAL_START + REVEAL_SPREAD + REVEAL_DURATION);
    }
  });

  it("lets a single word brighten straight away instead of waiting", () => {
    const [only] = revealWords("Word");
    expect(Number.parseFloat(only!.start) + REVEAL_DURATION).toBeCloseTo(REVEAL_START + REVEAL_DURATION);
  });

  it("lights the words strictly in reading order", () => {
    const starts = revealWords("a b c d e").map((entry) => Number.parseFloat(entry.start));
    for (let i = 1; i < starts.length; i += 1) {
      expect(starts[i]!).toBeGreaterThan(starts[i - 1]!);
    }
  });

  it("keeps the whole stagger inside the timeline, before the block exits", () => {
    const words = revealWords(Array.from({ length: 45 }, () => "word").join(" "));
    const last = Number.parseFloat(words[words.length - 1]!.start) + REVEAL_DURATION;
    expect(last).toBeLessThan(100);
  });
});
