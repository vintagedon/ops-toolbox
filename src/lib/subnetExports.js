/**
 * @file subnetExports.js
 * @description Bounded atomic JSON parsing and safe self-contained CSV/SVG serialization
 * @license MIT
 */
import { getProfile, RULE_REVISION, RULE_VERIFIED_DATE } from './subnetProfiles.js';
import { inspectPlan, nodeId, planFromTree, validateTree } from './subnetPlan.js';

export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;
export const PLAN_SCHEMA_VERSION = 1;
const knownRevisions = new Set([RULE_REVISION]);

/** Call with File.size BEFORE reading a browser file; parsing also checks actual UTF-8 bytes. */
export function assertImportSize(bytes) {
  if (!Number.isSafeInteger(bytes) || bytes < 0 || bytes > MAX_IMPORT_BYTES) throw new Error('Plan import must be at most 2 MiB');
}

/**
 * Save preserves invalid plans, marked as needing validation, within the import budget.
 * Oversized local notes remain in memory; callers must show the thrown Save-size error.
 */
export function exportPlanJSON(state) {
  const summary = inspectPlan(state);
  const text = JSON.stringify({ schemaVersion: PLAN_SCHEMA_VERSION, profile: state.profile, ruleRevision: RULE_REVISION, verifiedDate: RULE_VERIFIED_DATE, needsValidation: !summary.valid, root: validateTree(state.root) });
  if (text.length > MAX_IMPORT_BYTES || new TextEncoder().encode(text).byteLength > MAX_IMPORT_BYTES) {
    throw new Error('Plan Save exceeds 2 MiB; shorten notes before saving.');
  }
  return text;
}

/**
 * All-or-nothing load. Unknown metadata or invalid structure leaves the identical state.
 * Derived counts, IDs and validation claims in input are discarded, never trusted.
 * A known rules revision is recalculated against this bundle; load resets undo/selection.
 */
export function importPlanJSON(text, previousState) {
  try {
    if (typeof text !== 'string') throw new Error('Plan JSON must be text');
    // Fast rejection avoids allocating another copy of obviously oversized input.
    assertImportSize(text.length);
    assertImportSize(new TextEncoder().encode(text).byteLength);
    const data = JSON.parse(text);
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Plan JSON must be an object');
    if (data.schemaVersion !== PLAN_SCHEMA_VERSION) throw new Error('Unknown plan schema version');
    getProfile(data.profile);
    if (!knownRevisions.has(data.ruleRevision)) throw new Error('Unknown plan rule revision');
    const state = planFromTree(data.root, data.profile);
    // Canonical metadata/number spelling can add bytes even to compact input.
    // Do not replace the current plan with a document that cannot be saved again.
    try { exportPlanJSON(state); } catch {
      throw new Error('Canonical plan exceeds the 2 MiB save budget; shorten notes before loading.');
    }
    return { state, error: null };
  } catch (error) { return { state: previousState, error: error.message }; }
}

function validSummary(state) {
  const summary = inspectPlan(state);
  if (!summary.valid) throw new Error('Invalid plan: repair marked leaves before CSV, SVG or print export');
  return summary;
}

function csvCell(value) {
  let text = String(value);
  // Cc/Cf cover control/format characters in addition to Unicode whitespace.
  if (/^[\s\p{Cc}\p{Cf}]*[=+\-@]/u.test(text)) text = "'" + text;
  return `"${text.replaceAll('"', '""')}"`;
}

/** RFC4180-style leaf table; every field quoted, spreadsheet formula prefixes neutralized. */
export function exportPlanCSV(state) {
  const { leaves } = validSummary(state);
  const profile = getProfile(state.profile);
  const rows = [['CIDR', 'Profile', 'Total', 'Reserved', 'Assignable', 'Note', 'RuleRevision', 'VerifiedDate'],
    ...leaves.map(leaf => [leaf.id, profile.label, leaf.total, leaf.reserved, leaf.assignable, leaf.note, RULE_REVISION, RULE_VERIFIED_DATE])];
  return rows.map(row => row.map(csvCell).join(',')).join('\r\n');
}

/** Replace XML 1.0-invalid characters (including lone surrogates), then escape all markup. */
function xml(text) {
  return String(text).replace(/[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '\uFFFD')
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;');
}
const lineBudget = 920;
const graphemes = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
const glyphWidth = char => char === '⸻' ? 42 : char === '⸺' ? 28 : /^[ -~]$/.test(char) ? 9 : 20;
function estimateWidth(text) {
  let width = 0;
  for (const char of text) width += glyphWidth(char);
  return width;
}

function wrapNote(note, measure) {
  const lines = [];
  for (const original of note.split(/\r\n|\r|\n/)) {
    const text = original.replaceAll('\t', '    ');
    let line = '', width = 0;
    function append(segment, cost) {
      if (line && width + cost > lineBudget) {
        lines.push(line);
        line = '';
        width = 0;
      }
      line += segment;
      width += cost;
    }
    if (!graphemes || /^[ -~]*$/.test(text)) {
      for (const char of text) append(char, measure(char));
    } else {
      for (const { segment } of graphemes.segment(text)) {
        const cost = measure(segment);
        if (cost <= lineBudget) append(segment, cost);
        else for (const char of segment) append(char, measure(char));
      }
    }
    lines.push(line);
  }
  return lines;
}

/**
 * Standalone SVG: proportional overview plus numbered full leaf ledger and wrapped notes.
 * Export-local semantic tokens use the current light palette; no external fonts/resources.
 * This serializer is prepared independently of the future accessible in-app map/print UI.
 */
export function exportPlanSVG(state, { measureText = estimateWidth } = {}) {
  // The browser can supply its local font metrics. The SVG fixes each note's
  // fitted length so a different viewer's font fallback cannot clip it.
  const widths = new Map();
  function measure(segment) {
    if (widths.has(segment)) return widths.get(segment);
    const width = measureText(segment);
    const measured = Number.isFinite(width) && width >= 0 ? width : estimateWidth(segment);
    if (widths.size < 1024) widths.set(segment, measured);
    return measured;
  }
  const summary = validSummary(state);
  const profile = getProfile(state.profile);
  const mapWidth = 960;
  const rectangles = summary.leaves.map((leaf, index) => {
    const x = 20 + ((leaf.network - summary.leaves[0].network) / summary.total) * mapWidth;
    const width = (leaf.total / summary.total) * mapWidth;
    return `<rect data-subnet="${leaf.id}" x="${x}" y="110" width="${width}" height="64" class="${index % 2 ? 'alternate' : 'base'}"><title>${index + 1}. ${leaf.id}</title></rect>`;
  });
  let y = 230;
  const ledger = [];
  for (const [index, leaf] of summary.leaves.entries()) {
    ledger.push(`<text x="20" y="${y}">${index + 1}. ${leaf.id} — total ${leaf.total}; reserved ${leaf.reserved}; assignable ${leaf.assignable}</text>`);
    y += 20;
    if (leaf.note) {
      for (const line of wrapNote(leaf.note, measure)) {
        const length = Math.min(lineBudget, measure(line));
        const fit = length > 0 ? ` textLength="${length.toFixed(3)}" lengthAdjust="spacingAndGlyphs"` : '';
        ledger.push(`<text class="note" xml:space="preserve" x="40" y="${y}"${fit}>${xml(line)}</text>`);
        y += 18;
      }
    }
    y += 10;
  }
  const height = y + 20;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="${height}" viewBox="0 0 1000 ${height}" role="img" aria-labelledby="title description">
<title id="title">${xml(profile.label)} subnet plan — ${nodeId(state.root)}</title>
<desc id="description">Address-space map and complete leaf ledger. Rule revision ${RULE_REVISION}, verified ${RULE_VERIFIED_DATE}. Capacity planning only; not actual utilization or deployment certification.</desc>
<style>
:root { --color-surface-1: 0 0% 100%; --color-surface-2: 220 15% 95%; --color-text-primary: 220 20% 10%; --color-text-secondary: 220 15% 35%; --color-accent-muted: 180 30% 90%; }
.background { fill: hsl(var(--color-surface-1)); }
text { fill: hsl(var(--color-text-primary)); font: 14px monospace; }
.note { fill: hsl(var(--color-text-secondary)); }
.base { fill: hsl(var(--color-accent-muted)); }
.alternate { fill: url(#hatch); }
</style>
<defs><pattern id="hatch" patternUnits="userSpaceOnUse" width="8" height="8"><rect width="8" height="8" fill="hsl(var(--color-surface-2))"/><path d="M0 8L8 0" stroke="hsl(var(--color-text-secondary))" stroke-width="1"/></pattern></defs>
<rect class="background" width="1000" height="${height}"/>
<text x="20" y="30">${xml(profile.label)} — ${nodeId(state.root)}</text>
<text x="20" y="55">Rules ${RULE_REVISION} | verified ${RULE_VERIFIED_DATE}</text>
<text x="20" y="80">Total ${summary.total} | reserved ${summary.reserved} | assignable ${summary.assignable}</text>
${rectangles.join('\n')}
<text x="20" y="200">Legend: alternating solid/hatched leaves in address order; widths show address count.</text>
${ledger.join('\n')}
</svg>`;
}
