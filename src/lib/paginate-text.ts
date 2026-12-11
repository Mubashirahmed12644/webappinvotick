/**
 * Long Payment Instructions / Terms that cannot be shown whole beside the totals go on pages of their own,
 * after the summary page. This is the arithmetic of which lines go on which of those pages, from the lines
 * the browser actually laid out — never a guess from the number of characters.
 *
 * Until 2026-12-11 the block was held to the totals box's height and everything past it was simply cut
 * off: of 90 test clauses 19 showed, on screen, in the PDF and on paper, with nothing saying more existed.
 *
 * Pure, so it is tested without a browser (paginate-text.test.ts).
 */
export type FlowLine = {
  /** Offset in the section's text of the line's first character. */
  start: number;
  /** Where the line sits, in sheet px, measured from any fixed point above the section's first line. */
  top: number;
};

export type FlowSection<K extends string = string> = {
  key: K;
  text: string;
  /** Every laid-out line, in order. */
  lines: FlowLine[];
};

export type FlowPiece<K extends string = string> = { key: K; text: string };

/**
 * Every line lands on exactly one page, in order. A section that continues onto the next page gets its
 * heading again there, and a heading is never left at the bottom of a page without a line under it.
 */
export function paginateText<K extends string>({
  sections,
  room,
  lineHeight,
  headingHeight,
  sectionGap,
}: {
  sections: FlowSection<K>[];
  /** Height a page has for headings and lines, in sheet px. */
  room: number;
  lineHeight: number;
  headingHeight: number;
  sectionGap: number;
}): FlowPiece<K>[][] {
  const pages: FlowPiece<K>[][] = [];
  let page: FlowPiece<K>[] = [];
  let used = 0;
  const turn = () => {
    if (page.length) pages.push(page);
    page = [];
    used = 0;
  };
  for (const s of sections) {
    let i = 0;
    while (i < s.lines.length) {
      const before = (page.length ? sectionGap : 0) + headingHeight;
      const left = room - used - before;
      const first = s.lines[i].top;
      let n = 0;
      while (i + n < s.lines.length && s.lines[i + n].top - first + lineHeight <= left + 0.01) n++;
      if (n === 0) {
        if (page.length) {
          turn();
          continue;
        }
        // A page with no room for even one line cannot be filled any other way; take one and move on.
        n = 1;
      }
      const from = s.lines[i].start;
      const to = i + n < s.lines.length ? s.lines[i + n].start : s.text.length;
      page.push({ key: s.key, text: s.text.slice(from, to).replace(/\n$/, "") });
      used += before + (s.lines[i + n - 1].top - first + lineHeight);
      i += n;
      if (i < s.lines.length) turn();
    }
  }
  turn();
  return pages;
}
