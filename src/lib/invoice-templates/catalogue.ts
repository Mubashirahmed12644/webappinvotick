import type { TemplateEntry } from "./types";
import { ADVANCED } from "./catalogue-advanced.ts";

/**
 * The template catalogue: today's ten (legacy, drawn by InvoiceDocument exactly as now), the fifty-nine advanced
 * templates (catalogue-advanced.ts, drawn by the composing engine), and one reserved slot.
 *
 * Tier: today's ten stay free. For the fifty-nine, `scoreOf` + low ink decide (see docs/templates-research.md).
 *
 * The ids are stable forever: an invoice stores `templateKey`, a shared snapshot freezes it, and events
 * carry it as `template_id`. Rename a name, never an id. The 46 templates of the first attempt (branch
 * feat/templates-50) were never released, so their ids are free to go.
 */

function legacy(n: number, name: string, color: string | null, header: number | null, forWho: string): TemplateEntry {
  return {
    id: `legacy-${String(n).padStart(2, "0")}`,
    name,
    family: "classic",
    layoutId: "legacy",
    tier: "free",
    forWho,
    reason: "Today's seeded template, kept exactly as it draws now (never taken away or changed).",
    legacy: {
      templateId: `00000000-0000-0000-0001-${String(n).padStart(12, "0")}`,
      templateStyle: n,
      color,
      headerId: header == null ? null : `00000000-0000-0000-0002-${String(header).padStart(12, "0")}`,
    },
  };
}

export const CATALOGUE: TemplateEntry[] = [
  // ── Today's ten (TemplateSeeder.kt), unchanged — the legacy renderer draws them ─────────────────────
  legacy(1, "Classic Professional", "#0D4DC0", 4, "Everyone: today's default, used on 92% of invoices."),
  legacy(2, "Modern Minimal", null, 1, "Anyone who wants today's look with a light photo header."),
  legacy(3, "Corporate Blue", "#9269FF", null, "Offices and agencies that like a solid colour band."),
  legacy(4, "Creative Green", "#95C7D5", 6, "Small studios and shops with a fresh, light header."),
  legacy(5, "Elegant Brown", "#663E37", 5, "Boutiques and caterers who want a warm header."),
  legacy(6, "Simple White", null, 2, "Anyone who prints a lot and wants a quiet header."),
  legacy(7, "Modern Gray", "#50535A", 3, "Workshops and B2B suppliers: neutral and sober."),
  legacy(8, "Navy Blue", "#01224C", 8, "Consultants and firms that want a dark, formal header."),
  legacy(9, "Warm Orange", "#AD4800", 7, "Food, events and retail: warm and friendly."),
  legacy(10, "Burgundy Red", "#702D3D", 9, "Legal, real estate and premium services."),

  // ── The advanced set (catalogue-advanced.ts): fifty-nine compositions, no two alike ─────────────────────
  ...ADVANCED,

  // ── Reserved: the customer's own design (he will send the logo and the invoice) ─────────────────────
  {
    id: "customer-inspired-01",
    name: "Customer design (reserved)",
    family: "logo",
    layoutId: "banner",
    tier: "premium",
    forWho: "Reserved for the template inspired by the customer's invoice the owner will send.",
    reason: "Slot kept so the catalogue order and ids do not move when it arrives.",
    reserved: true,
  },
];

export const TEMPLATE_BY_ID: Record<string, TemplateEntry> = Object.fromEntries(CATALOGUE.map((e) => [e.id, e]));

/** Templates that draw something (the reserved slot does not). */
export const RENDERABLE = CATALOGUE.filter((e) => !e.reserved);
