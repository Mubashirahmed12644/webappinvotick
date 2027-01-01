/**
 * The colours of the "Regalia" design (header kind "regal"). Its gold is the design's own and never moves; the indigo
 * and the violet are derived from the document's accent, so a person's own colour still gives a finished page.
 */
import { mix, rotate, tint } from "./colors.ts";

export const GOLD = {
  light: "#FFE08A",
  mid: "#F1C75B",
  deep: "#D9A434",
  pill: "linear-gradient(90deg,#F6DC8E,#D9A434)",
  badge: "linear-gradient(140deg,#FFE9A8,#D69B2D)",
  cardLine: "#E3BC5C",
  cardFill: "#FFFAEC",
} as const;

/** [accent] is the accent as the page draws it (already deep enough to carry white text). */
export function regalColors(accent: string, paper = "#ffffff") {
  const night = rotate(accent, -40, 1.15, 0.36);
  const dusk = rotate(accent, -22, 1, 0.71);
  return {
    night,
    /** Text on gold, and the card's heading. */
    onGold: night,
    head: `linear-gradient(115deg,${night},${dusk} 52%,${accent})`,
    /** The glow in the header's far corner. */
    glow: mix(rotate(accent, 18, 1.1, 1.35), accent, 0.15),
    tableFrom: rotate(accent, -29, 1, 0.56),
    stripe: tint(accent, 0.075, paper),
    lavender: mix(accent, "#ffffff", 0.84),
    footer: `linear-gradient(100deg,${night},${mix(dusk, accent, 0.45)})`,
  };
}
