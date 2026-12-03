/**
 * Apply the human-verified corrections to the generated label tables, without calling the network.
 *
 * `generate-label-translations.mjs` fetches 24 languages and is the right tool when the LABEL SET
 * changes. This one is for when only the corrections change: it reads the tables that are already
 * committed, merges `invoice-labels-overrides.ts` over them, repairs the brand name, and rewrites
 * both the web table and the app's Kotlin copy from the same data.
 *
 * ## The guard at the bottom is the point
 *
 * An earlier attempt at this ran as a one-liner, its regex escaping was mangled by the shell, the
 * parse silently returned `{}` — and it wrote two empty tables over 1,776 committed translations.
 * Git had them, so nothing was lost. Nothing about the failure was visible until afterwards, which
 * is the part worth engineering against: this refuses to write anything if the parse produced less
 * than it read.
 *
 *   node scripts/apply-label-overrides.mjs
 *   APP_REPO=<an invoice-kmp-app worktree> node scripts/apply-label-overrides.mjs
 *
 * Paths are resolved from this file, not from the shell's folder, so it runs from anywhere. The app
 * is `APP_REPO`, or the checkout at `~/Documents/Invotick/invoice-kmp-app`. It lived at
 * `~/Documents/invoice-kmp-app` until the repos moved into one folder; this script kept pointing
 * there, so the app's copy was never regenerated after 0151 added `footerContact` — 24 languages
 * showed the business's own footer heading as "Contact us" in English (decision 0175).
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const WEB_ROOT = fileURLToPath(new URL("..", import.meta.url));
const WEB_TABLE = join(WEB_ROOT, "src/lib/invoice-labels-i18n.ts");
const OVERRIDES = join(WEB_ROOT, "src/lib/invoice-labels-overrides.ts");
const APP_REPO = process.env.APP_REPO ?? "/Users/ahmedmubashir/Documents/Invotick/invoice-kmp-app";
const APP_TABLE = join(
  APP_REPO,
  "core/common/src/commonMain/kotlin/invotick/invoicemaker/core/common/model/InvoiceLabelTranslations.kt",
);
// Checked before anything is written: a wrong app path used to fail only AFTER the web table had
// been rewritten, leaving the two copies apart — the exact state this script exists to prevent.
if (!existsSync(dirname(APP_TABLE))) {
  console.error(`REFUSING TO WRITE: no app checkout at ${APP_REPO} (set APP_REPO)`);
  process.exit(1);
}

/** The generated file writes JSON-shaped objects, so they can be parsed as JSON. */
function readGenerated(src, name) {
  const start = src.indexOf(`export const ${name}`);
  if (start < 0) throw new Error(`${name} not found`);
  const open = src.indexOf("{", start);
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    if (src[i] === "{") depth++;
    else if (src[i] === "}") {
      depth--;
      if (depth === 0) return JSON.parse(src.slice(open, i + 1));
    }
  }
  throw new Error(`${name}: unbalanced braces`);
}

/** The overrides file is TypeScript — unquoted keys — so it is parsed, not JSON.parse'd. */
function readOverrides(src) {
  const start = src.indexOf("LABEL_TRANSLATION_OVERRIDES");
  const open = src.indexOf("{", start);
  const out = {};
  let i = open + 1;
  while (i < src.length) {
    const lang = /\s*"([\w-]+)":\s*\{/y;
    lang.lastIndex = i;
    const m = lang.exec(src);
    if (!m) break;
    let j = lang.lastIndex, depth = 1;
    while (j < src.length && depth > 0) {
      if (src[j] === "{") depth++;
      else if (src[j] === "}") depth--;
      j++;
    }
    const body = src.slice(lang.lastIndex, j - 1);
    out[m[1]] = Object.fromEntries(
      [...body.matchAll(/^\s*(\w+):\s*"((?:[^"\\]|\\.)*)"/gm)].map((e) => [e[1], e[2]]),
    );
    i = j;
    const comma = /\s*,\s*/y;
    comma.lastIndex = i;
    if (comma.exec(src)) i = comma.lastIndex;
  }
  return out;
}


// French, Portuguese, Spanish, Arabic, Hindi, Burmese and Thai are written by hand (src/lib/invoice-labels-<code>.ts, decisions 0185, 0187)
// and each REPLACES its machine row whole — every key, both tables — so the web table, the app's Kotlin copy and the
// renderer's own set are the same words. An empty parse refuses to run rather than dropping a language from both copies.
// Adding a hand-written language is its file and one code here.
const CURATED = ["fr", "pt", "es", "ar", "de", "fa", "hi", "id", "my", "nl", "pl", "sv", "th", "tr", "zh", "ur"];
// A curated set that also stands for a reader code of the share page's picker (translate.ts `LANGUAGES`): the picker
// offers Chinese as "zh-CN", so that row is the hand-written Simplified set too, and a Chinese document reads the same
// words whether it was written in Chinese or picked from the list.
const CURATED_ALIASES = { zh: ["zh-CN"] };
function readCurated(code, src) {
  const NAME = code.toUpperCase();
  const block = (name) => {
    const m = src.match(new RegExp(`export const ${name}[^{]*\\{([\\s\\S]*?)\\n\\};`));
    if (!m) throw new Error(`${name} not found in invoice-labels-${code}.ts`);
    const out = Object.fromEntries([...m[1].matchAll(/^\s*(\w+):\s*"((?:[^"\\]|\\.)*)"/gm)].map((e) => [e[1], JSON.parse(`"${e[2]}"`)]));
    if (Object.keys(out).length === 0) throw new Error(`${name} parsed empty`);
    return out;
  };
  return { invoice: block(`${NAME}_LABELS`), estimate: block(`${NAME}_ESTIMATE_LABELS`) };
}

const genSrc = readFileSync(WEB_TABLE, "utf8");
const table = readGenerated(genSrc, "LABEL_TRANSLATIONS");
const estimate = readGenerated(genSrc, "ESTIMATE_LABEL_TRANSLATIONS");
const overrides = readOverrides(readFileSync(OVERRIDES, "utf8"));

const before = Object.values(table).reduce((n, m) => n + Object.keys(m).length, 0);
console.log(`read ${Object.keys(table).length} languages / ${before} strings`);
console.log(`overrides for ${Object.keys(overrides).length} languages`);

// The brand name is a proper noun. Translation ate the k in zh-CN, th, nl and ne, and produced
// "Invotik" in ms. A company's name is not a word to translate; it is how people find the app.
// The transliterations into Devanagari, Bengali, Gujarati and Ethiopic are out of a Latin
// pattern's reach and are fixed by hand in the overrides instead.
const BRAND = /\bInvot[a-zA-Z]{0,4}\b/g;
let brandFixed = 0;
let applied = 0;
for (const code of Object.keys(table)) {
  for (const k of Object.keys(table[code])) {
    const fixed = table[code][k].replace(BRAND, "Invotick");
    if (fixed !== table[code][k]) {
      table[code][k] = fixed;
      brandFixed++;
    }
  }
  const ov = overrides[code];
  if (ov) {
    Object.assign(table[code], ov);
    applied += Object.keys(ov).length;
  }
}

for (const code of CURATED) {
  const curated = readCurated(code, readFileSync(join(WEB_ROOT, `src/lib/invoice-labels-${code}.ts`), "utf8"));
  for (const key of [code, ...(CURATED_ALIASES[code] ?? [])]) {
    table[key] = curated.invoice;
    estimate[key] = curated.estimate;
  }
  applied += Object.keys(curated.invoice).length + Object.keys(curated.estimate).length;
  console.log(`${code} replaced whole from invoice-labels-${code}.ts: ${Object.keys(curated.invoice).length} + ${Object.keys(curated.estimate).length} estimate`);
}

const after = Object.values(table).reduce((n, m) => n + Object.keys(m).length, 0);
console.log(`brand name repaired in ${brandFixed} strings`);
console.log(`corrections applied: ${applied}`);

// ── Refuse to write a table smaller than the one that was read ──────────────────────────────
if (after < before || Object.keys(table).length < 20 || after < 700) {
  console.error(
    `REFUSING TO WRITE: parsed ${Object.keys(table).length} languages / ${after} strings, ` +
      `read ${before}. Something did not parse.`,
  );
  process.exit(1);
}
if (applied === 0) {
  console.error("REFUSING TO WRITE: zero corrections applied — the overrides did not parse.");
  process.exit(1);
}

const head = genSrc.slice(0, genSrc.indexOf("export const LABEL_TRANSLATIONS"));
writeFileSync(
  WEB_TABLE,
  head +
    `export const LABEL_TRANSLATIONS: Record<string, Partial<InvoiceLabels>> = ${JSON.stringify(table, null, 2)};\n\n` +
    `// Only the strings an ESTIMATE says differently. Merged OVER the invoice table when the document\n` +
    `// is an estimate — otherwise a translated estimate is headed "Invoice" in every language, which\n` +
    `// tells a client they have been billed for something they were only quoted.\n` +
    `export const ESTIMATE_LABEL_TRANSLATIONS: Record<string, Partial<InvoiceLabels>> = ${JSON.stringify(estimate, null, 2)};\n`,
);
console.log(`wrote ${WEB_TABLE}`);

// The web table's git blob id, stamped into the app's copy. The app's test reads that exact blob out
// of this repository and compares it with the Kotlin maps, so a hand edit, a partial run or a copy
// made from a table that was never committed turns the app's suite red.
const tableBlob = execFileSync("git", ["-C", WEB_ROOT, "hash-object", WEB_TABLE], { encoding: "utf8" }).trim();

const ktMap = (obj) =>
  Object.entries(obj)
    .map(
      ([code, labels]) =>
        `    "${code}" to mapOf(\n` +
        Object.entries(labels)
          .map(([k, v]) => `        "${k}" to ${JSON.stringify(v)},`)
          .join("\n") +
        `\n    ),`,
    )
    .join("\n");

writeFileSync(
  APP_TABLE,
  `package invotick.invoicemaker.core.common.model

// GENERATED — do not edit by hand. Corrections belong in
// Webinvotick/src/lib/invoice-labels-overrides.ts, because this file is overwritten whole.
//
// The invoice labels, pre-translated. The app renders them without asking anyone, which is the
// point: they are fixed strings, and sending them to a translation service per document was the
// bulk of the traffic through a rate-limited endpoint.
//
// Emitted from the SAME data as the web table, so the two cannot drift apart. If they did, the
// sender would preview a wording the receiver never sees.
//
// The values below carry ${applied} human corrections from a per-language review of every label in an
// invoice context — see the overrides file for what was wrong and why.
//
// web-table-blob: ${tableBlob}
// (git blob of Webinvotick/src/lib/invoice-labels-i18n.ts this was generated from; checked by
// InvoiceLabelTableIsTheWebsTest in :data)
val INVOICE_LABEL_TRANSLATIONS: Map<String, Map<String, String>> = mapOf(
${ktMap(table)}
)

/** Only what an ESTIMATE says differently — merged over the map above when documentType is ESTIMATE. */
val ESTIMATE_LABEL_TRANSLATIONS: Map<String, Map<String, String>> = mapOf(
${ktMap(estimate)}
)
`,
);
console.log(`wrote ${APP_TABLE}`);
