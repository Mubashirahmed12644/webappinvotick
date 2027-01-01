/**
 * The text scale of the Premium designs, in sheet px on the 794 px A4 sheet (1 px = 0.75 pt).
 *
 * One floor and a few ceilings, held here so no design can set a label in a size nobody reads on paper, or a name or a
 * title so large that a normal invoice runs to a second page. Money and identifiers may go under the floor only where
 * the other choice is cutting them off: they shrink, they are never truncated.
 */
export const TYPE = {
  /** 8 pt: labels, terms, payment details, item descriptions, footnotes. */
  floor: 10.7,
  /** 9 pt: the lines under a party's name. */
  party: 11.5,
  /** 19.5 pt: a party's name. */
  nameMax: 26,
  /** 24 pt: a figure in the totals. */
  totalMax: 32,
  /** 45 pt: the one headline figure a design shows above the table. */
  headlineMax: 60,
  /** 60 pt: the document's title. */
  titleMax: 80,
} as const;

/** The smallest the payment and terms text is drawn beside the totals, as a share of its 14 px: the floor. */
export const PREMIUM_MIN_FIT = 0.765;

/** How tightly a Premium design's gaps are set. The floor above makes the small text taller; the gaps give it back. */
export const PREMIUM_SPACE = 0.92;
