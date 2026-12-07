import { describe, it, expect } from 'vitest';
import Papa from 'papaparse';
import { createPlan, applyPlanAction, inspectPlan, planFromTree } from '../../src/lib/subnetPlan.js';
import { RULE_REVISION } from '../../src/lib/subnetProfiles.js';
import { exportPlanJSON, importPlanJSON, assertImportSize, exportPlanCSV, exportPlanSVG } from '../../src/lib/subnetExports.js';
const act = (state, action) => applyPlanAction(state, action).state;
const saved = () => JSON.parse(exportPlanJSON(createPlan('10.0.0.0/24')));
const node = (network, prefix, children = null) => ({ network, prefix, note: '', children });

describe('bounded atomic JSON portability', () => {
  it.each(['a', 'é'])('round trips an exact 2 MiB compact save with %s note text', character => {
    const data = { schemaVersion: 1, profile: 'generic', ruleRevision: RULE_REVISION, verifiedDate: '2026-12-05', needsValidation: false, root: node(167772160, 24) };
    const encoder = new TextEncoder();
    const budget = 2097152 - encoder.encode(JSON.stringify(data)).byteLength;
    const width = encoder.encode(character).byteLength;
    data.root.note = character.repeat(Math.floor(budget / width)) + 'a'.repeat(budget % width);
    const input = JSON.stringify(data);
    expect(encoder.encode(input).byteLength).toBe(2097152);
    const loaded = importPlanJSON(input, createPlan('192.168.0.0/24'));
    expect(loaded.error).toBeNull();
    const output = exportPlanJSON(loaded.state);
    expect(encoder.encode(output).byteLength).toBe(2097152);
    const reloaded = importPlanJSON(output, loaded.state);
    expect(reloaded.error).toBeNull();
    expect(reloaded.state.root.note).toBe(data.root.note);
  });
  it('rejects imported canonical metadata growth atomically within the same 2 MiB budget', () => {
    const data = { schemaVersion: 1, profile: 'generic', ruleRevision: RULE_REVISION, root: node(167772160, 24) };
    data.root.note = 'a'.repeat(2097152 - new TextEncoder().encode(JSON.stringify(data)).byteLength);
    const input = JSON.stringify(data);
    expect(new TextEncoder().encode(input).byteLength).toBe(2097152);
    const previous = act(createPlan('10.0.0.0/24'), { type: 'split', id: '10.0.0.0/24' });
    const result = importPlanJSON(input, previous);
    expect(result.error).toMatch(/canonical.*2 MiB/i);
    expect(result.state).toBe(previous);
  });
  it.each(['a'.repeat(2097153), '💻'.repeat(524288)])('rejects oversized Save without truncating local notes or changing state (%#)', note => {
    const original = createPlan('10.0.0.0/24');
    const edited = act(original, { type: 'note', id: original.selection, note });
    const before = { ...edited };
    expect(() => exportPlanJSON(edited)).toThrow(/save.*2 MiB.*shorten notes/i);
    expect(edited).toEqual(before);
    expect(edited.root.note).toBe(note);
    expect(original.root.note).toBe('');
  });

  it('round trips hierarchy/notes/profile, discards IDs and recomputes forged counts', () => {
    let state = createPlan('10.0.0.0/24', 'gcp');
    state = act(state, { type: 'split', id: state.selection });
    state = act(state, { type: 'note', id: '10.0.0.0/25', note: '<script>&\n"notes"' });
    const data = JSON.parse(exportPlanJSON(state));
    data.root.children[0].id = data.root.children[1].id = 'fake-duplicate';
    data.total = data.reserved = data.assignable = -99;
    data.root.children[0].assignable = 999999;
    const result = importPlanJSON(JSON.stringify(data), state);
    expect(result.error).toBeNull();
    expect(result.state.root).toEqual(state.root);
    expect(result.state).toMatchObject({ profile: 'gcp', undo: null, selection: '10.0.0.0/24' });
    expect(inspectPlan(result.state)).toMatchObject({ total: 256, reserved: 8, assignable: 248 });
  });
  it('saves and restores invalid plans without certifying them', () => {
    const state = act(createPlan('10.0.0.0/30'), { type: 'profile', profile: 'aws' });
    const json = exportPlanJSON(state);
    expect(JSON.parse(json).needsValidation).toBe(true);
    const result = importPlanJSON(json, createPlan('10.0.0.0/24'));
    expect(result.error).toBeNull();
    expect(inspectPlan(result.state)).toMatchObject({ valid: false, reserved: null, assignable: null });
    expect(() => exportPlanCSV(result.state)).toThrow(/invalid/i);
    expect(() => exportPlanSVG(result.state)).toThrow(/invalid/i);
  });
  it.each([
    ['unknown schema', data => { data.schemaVersion = 2; }],
    ['wrong schema type', data => { data.schemaVersion = '1'; }],
    ['unknown profile', data => { data.profile = 'constructor'; }],
    ['array profile', data => { data.profile = ['aws']; }],
    ['null profile', data => { data.profile = null; }],
    ['unknown rule revision', data => { data.ruleRevision = 'future'; }],
    ['missing note', data => { delete data.root.note; }],
    ['wrong network type', data => { data.root.network = '10.0.0.0'; }],
    ['fractional prefix', data => { data.root.prefix = 24.5; }],
    ['excessive prefix depth', data => { data.root.prefix = 33; }],
    ['duplicate leaves', data => { data.root.children = [node(167772160, 25), node(167772160, 25)]; }],
    ['overlapping leaves', data => { data.root.children = [node(167772160, 24), node(167772288, 25)]; }],
    ['outside parent', data => { data.root.children = [node(167772160, 25), node(167772416, 25)]; }],
    ['unpaired child', data => { data.root.children = [node(167772160, 25)]; }],
  ])('%s leaves all prior state intact', (_, corrupt) => {
    const state = act(createPlan('10.0.0.0/24'), { type: 'split', id: '10.0.0.0/24' });
    const data = saved(); corrupt(data);
    const result = importPlanJSON(JSON.stringify(data), state);
    expect(result.error).toBeTruthy();
    expect(result.state).toBe(state);
  });
  it('rejects malformed/oversized UTF-8 input atomically and guards File.size before any read', () => {
    const state = createPlan('10.0.0.0/24');
    for (const text of ['{', 'null', '[]', '"plan"', ' '.repeat(2097153), '💻'.repeat(524289)]) {
      expect(importPlanJSON(text, state).state).toBe(state);
      expect(importPlanJSON(text, state).error).toBeTruthy();
    }
    expect(() => assertImportSize(2097152)).not.toThrow();
    expect(() => assertImportSize(2097153)).toThrow(/2 MiB/);
    expect(() => assertImportSize(-1)).toThrow();
  });
  it('accepts exact 2 MiB input and rejects excessive node count before replacement', () => {
    const state = createPlan('10.0.0.0/24');
    const json = exportPlanJSON(state);
    expect(importPlanJSON(json + ' '.repeat(2097152 - new TextEncoder().encode(json).length), state).error).toBeNull();
    function fixture(network, prefix) { return node(network, prefix, prefix === 27 ? null : [fixture(network, prefix + 1), fixture(network + 2 ** (31 - prefix), prefix + 1)]); }
    const data = { ...saved(), root: fixture(167772160, 16) };
    expect(importPlanJSON(JSON.stringify(data), state)).toMatchObject({ state, error: expect.any(String) });
  });
  it('accepts structural depth 32 without enumerating addresses and canonicalizes host bits', () => {
    function chain(prefix) { return node(0, prefix, prefix === 32 ? null : [chain(prefix + 1), node(2 ** (31 - prefix), prefix + 1)]); }
    const deep = { ...saved(), root: chain(0) };
    expect(importPlanJSON(JSON.stringify(deep), createPlan('0.0.0.0/0')).error).toBeNull();
    const hostBits = { ...saved(), root: node(3232235905, 25) };
    const normalized = importPlanJSON(JSON.stringify(hostBits), createPlan('0.0.0.0/0')).state;
    expect(normalized.root.network).toBe(3232235904);
    expect(normalized.normalized).toBe(true);
  });
});

describe('portable safe leaf exports', () => {
  it.each(['=SUM(A1:A2)', '+1', '-1', '@x', ' \t\r\n=1', '\u0000\u001f@x', '\u0085=1', '\uFEFF+1'])('neutralizes spreadsheet note %j even behind whitespace/control characters', note => {
    const state = act(createPlan('10.0.0.0/24'), { type: 'note', id: '10.0.0.0/24', note });
    const rows = Papa.parse(exportPlanCSV(state), { header: true }).data;
    expect(rows[0].Note).toBe("'" + note);
  });
  it('quotes commas, quotes and newlines while preserving benign notes and emitting leaves only', () => {
    let state = act(createPlan('10.0.0.0/24', 'aws'), { type: 'split', id: '10.0.0.0/24' });
    state = act(state, { type: 'note', id: '10.0.0.0/25', note: 'alpha, "beta"\ngamma' });
    const rows = Papa.parse(exportPlanCSV(state), { header: true }).data;
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ CIDR: '10.0.0.0/25', Profile: 'AWS', Total: '128', Reserved: '5', Assignable: '123', Note: 'alpha, "beta"\ngamma', RuleRevision: RULE_REVISION, VerifiedDate: '2026-12-05' });
  });
  it('serializes parseable self-contained escaped SVG with proportional areas and full note text', () => {
    const root = node(167772160, 24, [node(167772160, 25), node(167772288, 25, [node(167772288, 26), node(167772352, 26)])]);
    root.children[0].note = '<script>alert("x")</script> &\n\u0000tail';
    const svg = exportPlanSVG(planFromTree(root, 'generic'));
    const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
    expect(doc.querySelector('parsererror')).toBeNull();
    expect(doc.querySelector('script, image, foreignObject, a')).toBeNull();
    expect(doc.documentElement.textContent).toContain('<script>alert("x")</script> &');
    expect(doc.documentElement.textContent).toContain('tail');
    expect(doc.documentElement.textContent).toContain(RULE_REVISION);
    expect(doc.documentElement.textContent).toContain('Legend');
    expect([...doc.querySelectorAll('[data-subnet]')].map(rect => Number(rect.getAttribute('width')))).toEqual([480, 240, 240]);
    expect(svg).not.toMatch(/(?:href|src)=|@import|https?:\/\/(?!www\.w3\.org\/2000\/svg)/);
  });
  it('wraps long wide-glyph notes without losing graphemes or letting tabs take over a line', () => {
    const note = '😀'.repeat(110) + '👨‍👩‍👧‍👦' + '中'.repeat(110) + '\t' + 'final';
    const state = act(createPlan('10.0.0.0/24'), { type:'note', id:'10.0.0.0/24', note });
    const doc = new DOMParser().parseFromString(exportPlanSVG(state), 'image/svg+xml');
    const lines = [...doc.querySelectorAll('text.note')].map(line=>line.textContent);
    const estimatedWidth = text => [...text].reduce((width, char)=>width + (/^[ -~]$/.test(char)?9:20),0);
    expect(lines.every(line=>estimatedWidth(line)<=920)).toBe(true);
    expect(lines.some(line=>line.includes('👨‍👩‍👧‍👦'))).toBe(true);
    expect(lines.join('')).toBe(note.replaceAll('\t','    '));
  });
  it('keeps measured wide punctuation inside the standalone canvas', () => {
    const note = '⸺'.repeat(45) + '⸻'.repeat(50);
    const grammar = { '⸺': 28, '⸻': 42 };
    const measureText = text => [...text].reduce((width,char)=>width + (grammar[char] ?? 9),0);
    const state = act(createPlan('10.0.0.0/24'), { type:'note', id:'10.0.0.0/24', note });
    const doc = new DOMParser().parseFromString(exportPlanSVG(state,{measureText}), 'image/svg+xml');
    const lines = [...doc.querySelectorAll('text.note')];
    expect(lines.map(line=>line.textContent).join('')).toBe(note);
    for(const line of lines){
      const width = measureText(line.textContent);
      expect(width).toBeLessThanOrEqual(920);
      expect(Number(line.getAttribute('textLength'))).toBe(width);
      expect(line.getAttribute('lengthAdjust')).toBe('spacingAndGlyphs');
    }
  });
  it('keeps tiny map areas proportional instead of inventing a minimum width', () => {
    const root = node(0, 0, [node(0, 1), node(2147483648, 1)]);
    let current = root.children[0];
    for (let prefix = 2; prefix <= 32; prefix++) {
      current.children = [node(0, prefix), node(2 ** (32 - prefix), prefix)];
      current = current.children[0];
    }
    const doc = new DOMParser().parseFromString(exportPlanSVG(planFromTree(root, 'generic')), 'image/svg+xml');
    expect(Number(doc.querySelector('[data-subnet="0.0.0.0/32"]').getAttribute('width'))).toBeCloseTo(960 / 4294967296, 15);
  });
});
