/**
 * @file asciiBanner.test.js
 * @description Real browser figlet rendering from the six bundled fonts
 * @license MIT
 */
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import figlet from 'figlet/browser';
import { getAvailableFonts, generateBanner } from '../../src/lib/asciiBanner.js';

const fonts = ['Standard', 'Big', 'Slant', 'Banner', 'Block', 'Doom'];

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(() => { throw new Error('Unexpected font request'); }));
});
afterEach(() => {
  expect(fetch).not.toHaveBeenCalled();
  vi.unstubAllGlobals();
});

describe('supported browser fonts', () => {
  it('returns exactly the bundled fonts in menu order, as a fresh array', () => {
    expect(getAvailableFonts()).toEqual(fonts);
    getAvailableFonts().pop();
    expect(getAvailableFonts()).toEqual(fonts);
  });

  it.each(fonts)('renders %s from registered real browser font data', async font => {
    const result = await generateBanner('Hi', font);
    expect(result.trim().length).toBeGreaterThan(2);
    expect(result).toContain('\n');
    // The browser instance has no filesystem loader. This also catches a
    // regression to the Node entry that merely finds installed .flf files.
    expect(result).toBe(figlet.textSync('Hi', { font, width: 80, horizontalLayout: 'default' }));
  });

  it('preserves default-font and empty-input behavior', async () => {
    expect(await generateBanner('Hi')).toBe(await generateBanner('Hi', 'Standard'));
    expect((await generateBanner('')).trim()).toBe('');
  });

  it.each(['default', 'full', 'fitted'])('forwards width and %s layout', async horizontalLayout => {
    const text = 'Hello World Hello World';
    const result = await generateBanner(text, 'Standard', { width: 40, horizontalLayout });
    expect(result).toBe(figlet.textSync(text, { font: 'Standard', width: 40, horizontalLayout }));
  });

  it.each(['Missing font', 'constructor', '__proto__'])('rejects unsupported %s without fallback', async font => {
    await expect(generateBanner('Hi', font)).rejects.toThrow('Unsupported banner font');
  });
});
