/**
 * How big the A4 page is drawn on paper, as a share of the paper: the page is centred, leaving about 8 mm of white at
 * the sides and 11 mm top and bottom. Printers cannot reach the outer few millimetres, which otherwise cut the top and
 * sides off a full-width header picture. Used by the print rules (A4PagedFrame) and the free tool's PDF. The screen is
 * never scaled by it.
 */
export const PRINT_SCALE = 0.9244;
