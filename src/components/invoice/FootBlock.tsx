"use client";
import { type ReactNode, useLayoutEffect, useRef, useState } from "react";

/**
 * Something that stands at the foot of the summary page, above the footer (the Regalia design's sign-off and signature
 * line). It takes no room of its own, so it can never push a line or a total to another page: where the document
 * reaches down to it, it is not drawn.
 */
export function FootBlock({ side, inset, bottom, width, children }: { side: "start" | "end"; inset: number; bottom: number; width?: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(true);
  useLayoutEffect(() => {
    const el = ref.current;
    const root = el?.closest("[data-layout]");
    if (!el || !root || typeof ResizeObserver === "undefined") return;
    const blocks = [...root.querySelectorAll("[data-header], [data-items], [data-block], [data-totals]")];
    const check = () => {
      const box = el.getBoundingClientRect();
      if (box.height <= 0) return;
      setRoom(blocks.every((b) => b.getBoundingClientRect().bottom <= box.top - 2));
    };
    check();
    const ro = new ResizeObserver(check);
    ro.observe(root);
    for (const b of blocks) ro.observe(b);
    return () => ro.disconnect();
  });
  return (
    <div ref={ref} style={{ position: "absolute", insetInlineStart: side === "start" ? inset : undefined, insetInlineEnd: side === "end" ? inset : undefined, bottom, width, maxWidth: "48%", visibility: room ? undefined : "hidden" }}>
      {children}
    </div>
  );
}
