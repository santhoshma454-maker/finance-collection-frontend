import { TE_EXACT, TE_PATTERNS } from './te.js';

/**
 * Central translation engine.
 *
 * Translation keys are the English source strings (gettext style): every user-visible string lives once in
 * ./te.js (exact strings + patterns for sentences with numbers / names). Anything not in the dictionary is
 * left untouched, so member names, IDs, amounts, dates and any unknown text always stay as they are.
 */

const norm = (s) => s.replace(/\s+/g, ' ').trim();

const LOWER = new Map(Object.keys(TE_EXACT).map((k) => [k.toLowerCase(), TE_EXACT[k]]));
const PATTERNS = TE_PATTERNS.map(([src, out]) => [new RegExp(src, 'i'), out]);
const cache = new Map();

export const missing = new Set(); // untranslated strings seen at runtime (inspect window.__i18nMissing in dev)
if (typeof window !== 'undefined') window.__i18nMissing = missing;

function lookup(core) {
  if (Object.prototype.hasOwnProperty.call(TE_EXACT, core)) return TE_EXACT[core];
  const low = LOWER.get(core.toLowerCase());
  if (low) return low;
  for (const [re, out] of PATTERNS) {
    const m = core.match(re);
    if (m) {
      // $1..$9 -> captured groups; a captured group that is itself a known phrase is translated too
      return out.replace(/\$(\d)/g, (_, i) => {
        const g = m[Number(i)] ?? '';
        return Object.prototype.hasOwnProperty.call(TE_EXACT, g) ? TE_EXACT[g] : (LOWER.get(g.toLowerCase()) || g);
      });
    }
  }
  return null;
}

/** Translate a string to Telugu (keeps surrounding whitespace). Returns the input if no translation exists. */
export function toTelugu(text) {
  if (!text || !/[A-Za-z]/.test(text)) return text;
  const lead = text.match(/^\s*/)[0];
  const trail = text.match(/\s*$/)[0];
  const core = norm(text);
  if (cache.has(core)) {
    const c = cache.get(core);
    return c === null ? text : lead + c + trail;
  }
  const found = lookup(core);
  cache.set(core, found);
  if (found === null) {
    if (missing.size < 2000) missing.add(core);
    return text;
  }
  return lead + found + trail;
}

export function translate(text, lang) {
  return lang === 'te' ? toTelugu(text) : text;
}

/** For code-level strings: t('Hello {name}', 'te', { name: 'x' }) */
export function interpolate(text, vars) {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? vars[k] : `{${k}}`));
}

/**
 * Report titles / subtitles / headers / cells come from the server as "Org - Report Name", "Label: value  |  Label: value".
 * Translate each label and phrase, leave names, numbers, dates and amounts exactly as they are.
 */
export function toTeluguReportText(text) {
  if (typeof text !== 'string' || !/[A-Za-z]/.test(text)) return text;
  return text
    .split(/(\s+\|\s+|\s-\s|:\s)/)
    .map((part, i) => (i % 2 === 1 ? part : toTelugu(part)))
    .join('');
}
