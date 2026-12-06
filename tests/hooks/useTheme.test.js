import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { useLayoutEffect } from 'react';
import { renderHook, act } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { useTheme, THEMES } from '../../src/hooks/useTheme';

const KEY = 'ops-theme-preference';
const bootstrap = readFileSync('index.html', 'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
let mql;
function boot() { runInNewContext(bootstrap, { localStorage, window, document }); }
function expectPalette(palette) {
  expect(document.documentElement.getAttribute('data-theme')).toBe(palette);
  expect(document.documentElement.getAttribute('data-sentinel-theme')).toBe(palette);
}
beforeEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
  document.documentElement.removeAttribute('data-sentinel-theme');
  document.documentElement.style.backgroundColor = '';
  const listeners = new Set();
  mql = { matches: false, addEventListener: vi.fn((_, fn) => listeners.add(fn)), removeEventListener: vi.fn((_, fn) => listeners.delete(fn)), dispatch: () => listeners.forEach(fn => fn({ matches: mql.matches })) };
  vi.stubGlobal('matchMedia', vi.fn(() => mql));
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('theme bootstrap and mounted preference agreement', () => {
  it.each([
    [null, 'sea', 'sea', 'rgb(126, 157, 163)'],
    ['unknown', 'sea', 'sea', 'rgb(126, 157, 163)'],
    ['toString', 'sea', 'sea', 'rgb(126, 157, 163)'],
    ['light', 'light', 'light', 'rgb(255, 255, 255)'],
    ['sea', 'sea', 'sea', 'rgb(126, 157, 163)'],
    ['ember', 'ember', 'ember', 'rgb(40, 40, 40)'],
    ['dark', 'ember', 'ember', 'rgb(40, 40, 40)'],
    ['slate', 'ember', 'ember', 'rgb(40, 40, 40)'],
    ['system', 'system', 'light', 'rgb(255, 255, 255)'],
  ])('stored %s paints and mounts as %s', (stored, preference, palette, background) => {
    if (stored !== null) localStorage.setItem(KEY, stored);
    boot();
    expectPalette(palette);
    expect(document.documentElement.style.backgroundColor).toBe(background);
    const { result, unmount } = renderHook(() => useTheme());
    expect(result.current.preference).toBe(preference);
    expect(result.current.resolved).toBe(palette);
    expectPalette(palette);
    unmount();
    boot();
    const next = renderHook(() => useTheme());
    expect(next.result.current.preference).toBe(preference);
  });

  it('keeps Sea when storage access is blocked even on a dark OS', () => {
    mql.matches = true;
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked'); });
    boot();
    expectPalette('sea');
    expect(document.documentElement.style.backgroundColor).toBe('rgb(126, 157, 163)');
    const { result } = renderHook(() => useTheme());
    expect(result.current.preference).toBe('sea');
    act(() => result.current.setTheme('ember'));
    expectPalette('ember');
  });

  it('migrates legacy choices without requiring storage writes to succeed', () => {
    localStorage.setItem(KEY, 'dark');
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('read-only'); });
    boot();
    expectPalette('ember');
    const { result } = renderHook(() => useTheme());
    expect(result.current.resolved).toBe('ember');
  });

  it('persists literal System, tracks OS changes in its return value, and survives reload', () => {
    const { result, unmount } = renderHook(() => useTheme());
    act(() => result.current.setTheme('system'));
    expect(localStorage.getItem(KEY)).toBe('system');
    expect(result.current.resolved).toBe('light');
    act(() => { mql.matches = true; mql.dispatch(); });
    expect(result.current.resolved).toBe('ember');
    expectPalette('ember');
    unmount();
    boot();
    expectPalette('ember');
    expect(document.documentElement.style.backgroundColor).toBe('rgb(40, 40, 40)');
    const next = renderHook(() => useTheme());
    expect(next.result.current.preference).toBe('system');
    expect(next.result.current.resolved).toBe('ember');
  });

  it('does not let later OS changes replace an explicit selection', () => {
    localStorage.setItem(KEY, 'system');
    const { result } = renderHook(() => useTheme());
    act(() => result.current.setTheme('sea'));
    act(() => { mql.matches = true; mql.dispatch(); });
    expect(result.current.resolved).toBe('sea');
    expectPalette('sea');
  });

  it('sanitizes unsupported setter values and exposes only the accepted menu', () => {
    const { result } = renderHook(() => useTheme());
    expect(THEMES.map(t => t.value)).toEqual(['light', 'ember', 'sea', 'system']);
    act(() => result.current.setTheme('invalid'));
    expectPalette('sea');
    expect(localStorage.getItem(KEY)).toBe('sea');
  });
});

it('selecting System immediately uses the current OS palette after an explicit theme', () => {
  const painted = [];
  const { result } = renderHook(() => {
    const theme = useTheme();
    useLayoutEffect(() => { painted.push([theme.preference, document.documentElement.getAttribute('data-theme')]); });
    return theme;
  });
  mql.matches = true;
  act(() => result.current.setTheme('system'));
  expect(painted.filter(([preference]) => preference === 'system')).toEqual([['system', 'ember']]);
});
