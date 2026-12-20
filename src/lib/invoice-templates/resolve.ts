import { TEMPLATE_BY_ID } from "./catalogue";
import type { Density, LayoutId, ResolvedTemplate, TemplateEntry, TemplateTokens } from "./types";

/** What the renderer reads off a document to pick a template. All optional: absent = today's rendering. */
export interface TemplateFields {
  templateKey?: string | null;
  templateDensity?: string | null;
  templateTokens?: Partial<TemplateTokens> | null;
  templateSpec?: Partial<TemplateEntry> | null;
}

const LAYOUTS: ReadonlySet<string> = new Set<LayoutId>([
  "banner", "split", "sidebar", "centered", "receipt", "hero", "cards", "grid", "tax", "angled", "minimal", "compose",
]);

export function densityOf(v?: string | null): Density {
  return v === "compact" || v === "large" ? v : "normal";
}

/**
 * The template a document asks for, or null for today's renderer.
 *
 * Order: a full `templateSpec` the document carries (a template shipped from a server catalogue that this
 * build does not know yet — templates as data), else the catalogue entry named by `templateKey`. Either way
 * `templateTokens` is laid over the tokens last (a user's own colour, a server tweak). A legacy entry, a
 * reserved slot, an unknown key or an unknown layout resolve to null: the document draws exactly as today.
 */
export function resolveTemplate(data: TemplateFields | null | undefined): ResolvedTemplate | null {
  if (!data) return null;
  const spec = data.templateSpec;
  let entry: TemplateEntry | undefined;
  if (spec && spec.layoutId && LAYOUTS.has(spec.layoutId) && spec.tokens) {
    const known = spec.id ? TEMPLATE_BY_ID[spec.id] : undefined;
    entry = { ...(known ?? {}), ...spec } as TemplateEntry;
    if (known?.tokens) entry.tokens = { ...known.tokens, ...spec.tokens };
  } else if (data.templateKey) {
    entry = TEMPLATE_BY_ID[data.templateKey];
  }
  if (!entry || entry.reserved || !entry.tokens || !LAYOUTS.has(entry.layoutId)) return null;
  const tokens = data.templateTokens ? { ...entry.tokens, ...clean(data.templateTokens) } : entry.tokens;
  return { entry, tokens, density: densityOf(data.templateDensity) };
}

/** Drops null/undefined keys, so a partial override never blanks a token. */
function clean<T extends object>(o: T): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v != null)) as Partial<T>;
}

/**
 * The density axis: one font factor, one spacing factor. A user who picks a larger text size gets "large",
 * and every size and gap in the layout scales from these two numbers — nothing is a fixed height, so text
 * that grows pushes the layout rather than overflowing it.
 */
export const DENSITY: Record<Density, { font: number; space: number }> = {
  compact: { font: 0.9, space: 0.72 },
  normal: { font: 1, space: 1 },
  large: { font: 1.14, space: 1.12 },
};
