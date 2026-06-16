import type { DictionaryEntry, DictionarySearchResponse, DictionarySense } from "@lexibox/shared";
import { DICTIONARY_SOURCE } from "@lexibox/shared";
import { buildAudioUrl } from "./mw-audio.js";

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function asString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}
function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

/**
 * Strip Merriam-Webster markup tokens. Link/cross-reference tokens keep their display word;
 * `{bc}` (bold colon) is dropped; paired formatting tags are unwrapped; anything else `{…}`
 * is removed. `shortdef` is already plain, so only `vis`/`dt` text needs this.
 */
export function stripMarkup(text: string): string {
  return text
    .replace(
      /\{(?:sx|dxt|dx_def|a_link|d_link|i_link|et_link|mat|sxn)\|([^|}]*)(?:\|[^}]*)?\}/g,
      "$1",
    )
    .replace(/\{bc\}/g, "")
    .replace(/\{\/?(?:it|phrase|wi|inf|sup|sc|parahw|qword|gloss|dx|dx_ety|ma|rs)\}/g, "")
    .replace(/\{[^}]*\}/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function parseDefiningText(dt: unknown[]): DictionarySense | null {
  let definition = "";
  const examples: string[] = [];

  for (const item of dt) {
    if (!Array.isArray(item) || item.length < 2) continue;
    const [tag, content] = item as [unknown, unknown];
    if (tag === "text" && typeof content === "string") {
      definition += (definition ? " " : "") + stripMarkup(content);
    } else if (tag === "vis" && Array.isArray(content)) {
      for (const example of content) {
        if (isObject(example) && typeof example.t === "string") {
          examples.push(stripMarkup(example.t));
        }
      }
    }
  }

  definition = definition.trim();
  return definition ? { definition, examples } : null;
}

/** Recursively collect senses from MW's `def → sseq` tree by matching `["sense", { dt }]`. */
function collectSenses(node: unknown, out: DictionarySense[]): void {
  if (Array.isArray(node)) {
    if (node.length >= 2 && node[0] === "sense" && isObject(node[1]) && Array.isArray(node[1].dt)) {
      const sense = parseDefiningText(node[1].dt);
      if (sense) out.push(sense);
    }
    for (const child of node) collectSenses(child, out);
  } else if (isObject(node)) {
    for (const value of Object.values(node)) collectSenses(value, out);
  }
}

function normalizeEntry(raw: Record<string, unknown>): DictionaryEntry {
  const hwi = isObject(raw.hwi) ? raw.hwi : {};
  const meta = isObject(raw.meta) ? raw.meta : {};
  const headword = (asString(hwi.hw) ?? asString(meta.id) ?? "")
    .replace(/\*/g, "")
    .replace(/:\d+$/, "");

  const prs = asArray(hwi.prs);
  const firstPrs = isObject(prs[0]) ? prs[0] : undefined;
  const pronunciation = firstPrs ? asString(firstPrs.mw) : undefined;
  const sound = firstPrs && isObject(firstPrs.sound) ? firstPrs.sound : undefined;
  const audioUrl = buildAudioUrl(sound ? asString(sound.audio) : undefined);

  const inflections = asArray(raw.ins)
    .map((entry) => (isObject(entry) ? asString(entry.if) : undefined))
    .filter((value): value is string => Boolean(value))
    .map((value) => value.replace(/\*/g, ""));

  const senses: DictionarySense[] = [];
  collectSenses(raw.def, senses);
  if (senses.length === 0) {
    for (const short of asArray(raw.shortdef)) {
      const definition = asString(short);
      if (definition) senses.push({ definition, examples: [] });
    }
  }

  const functionalLabel = asString(raw.fl);

  return {
    headword,
    ...(functionalLabel ? { functionalLabel } : {}),
    ...(pronunciation ? { pronunciation } : {}),
    ...(audioUrl ? { audioUrl } : {}),
    inflections,
    senses,
    source: DICTIONARY_SOURCE,
  };
}

/**
 * Normalize a raw Merriam-Webster Learner's response. A found word yields entry objects
 * (one per homograph); a miss yields an array of suggestion strings.
 */
export function normalizeSearchResponse(raw: unknown): DictionarySearchResponse {
  if (!Array.isArray(raw) || raw.length === 0) {
    return { entries: [], suggestions: [] };
  }
  if (typeof raw[0] === "string") {
    return {
      entries: [],
      suggestions: raw.filter((value): value is string => typeof value === "string"),
    };
  }
  const entries = raw
    .filter(isObject)
    .map(normalizeEntry)
    .filter((entry) => entry.senses.length > 0);
  return { entries, suggestions: [] };
}
