/**
 * @file asciiBanner-loading.test.js
 * @description Fault injection for font registration and overlapping lazy loads
 * @license MIT
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

beforeEach(() => {
  vi.resetModules();
  vi.stubGlobal('fetch', vi.fn(() => { throw new Error('Unexpected font request'); }));
});
afterEach(() => {
  expect(fetch).not.toHaveBeenCalled();
  vi.restoreAllMocks();
  vi.doUnmock('figlet/importable-fonts/Standard.js');
  vi.unstubAllGlobals();
});

describe('font loading failures and concurrency', () => {
  it('rejects failed registration, then retries without poisoning the cache', async () => {
    const { default: figlet } = await import('figlet/browser');
    const parse = vi.spyOn(figlet, 'parseFont').mockImplementationOnce(() => {
      throw new Error('injected registration failure');
    });
    const { generateBanner } = await import('../../src/lib/asciiBanner.js');
    await expect(generateBanner('Hi')).rejects.toThrow('injected registration failure');
    const result = await generateBanner('Hi');
    expect(result.trim().length).toBeGreaterThan(2);
    expect(parse).toHaveBeenCalledTimes(2);
    await expect(generateBanner('Hi')).resolves.toBe(result);
    expect(parse).toHaveBeenCalledTimes(2);
  });

  it('shares an in-flight font registration while other fonts can finish', async () => {
    let release;
    const pending = new Promise(resolve => { release = resolve; });
    vi.doMock('figlet/importable-fonts/Standard.js', async importOriginal => {
      await pending;
      return importOriginal();
    });
    const { default: figlet } = await import('figlet/browser');
    const parse = vi.spyOn(figlet, 'parseFont');
    const { generateBanner } = await import('../../src/lib/asciiBanner.js');
    let standardFinished = false;
    const first = generateBanner('Hi').then(result => { standardFinished = true; return result; });
    const second = generateBanner('Other');
    try {
      const big = await generateBanner('Hi', 'Big');
      expect(big.trim().length).toBeGreaterThan(2);
      expect(standardFinished).toBe(false);
    } finally {
      release();
    }
    const results = await Promise.all([first, second]);
    expect(results[0]).not.toBe(results[1]);
    expect(parse.mock.calls.filter(([font]) => font === 'Standard')).toHaveLength(1);
    expect(parse.mock.calls.filter(([font]) => font === 'Big')).toHaveLength(1);
  });

  it('propagates rendering failure after a successful load', async () => {
    const { default: figlet } = await import('figlet/browser');
    vi.spyOn(figlet, 'text').mockImplementation((text, options, callback) => callback(new Error('render failed')));
    const { generateBanner } = await import('../../src/lib/asciiBanner.js');
    await expect(generateBanner('Hi')).rejects.toThrow('render failed');
  });
});
