/**
 * @file useTheme.js
 * @description Sentinel palette preference, legacy migration and live System resolution.
 * @author vintagedon
 * @license MIT
 */
import { useState, useEffect, useLayoutEffect, useCallback } from 'react';

const STORAGE_KEY = 'ops-theme-preference';
export const THEMES = [
  { value: 'light', label: 'Light' },
  { value: 'ember', label: 'Ember' },
  { value: 'sea', label: 'Sea' },
  { value: 'system', label: 'System' },
];
export const CONCRETE_THEMES = THEMES.filter(theme => theme.value !== 'system').map(theme => theme.value);

// Keep this small migration contract in agreement with the pre-paint bootstrap.
function normalizePreference(value) {
  if (value === 'dark' || value === 'slate') return 'ember';
  return THEMES.some(theme => theme.value === value) ? value : 'sea';
}
function readPreference() {
  try { return normalizePreference(localStorage.getItem(STORAGE_KEY)); }
  catch { return 'sea'; }
}
function getSystemPalette() {
  try { return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'ember' : 'light'; }
  catch { return 'light'; }
}
function applyTheme(resolved) {
  const root = document.documentElement;
  root.setAttribute('data-theme', resolved);
  root.setAttribute('data-sentinel-theme', resolved);
  root.style.colorScheme = resolved === 'ember' ? 'dark' : 'light';
  // The stylesheet now owns the same background the bootstrap painted.
  root.style.backgroundColor = '';
}

export function useTheme() {
  const [preference, setPreference] = useState(readPreference);
  const [systemPalette, setSystemPalette] = useState(getSystemPalette);
  const resolved = preference === 'system' ? systemPalette : preference;
  const setTheme = useCallback(value => {
    const next = normalizePreference(value);
    if (next === 'system') setSystemPalette(getSystemPalette());
    setPreference(next);
  }, []);

  useLayoutEffect(() => {
    applyTheme(resolved);
    try { localStorage.setItem(STORAGE_KEY, preference); } catch { /* Session choice still works. */ }
  }, [preference, resolved]);

  useEffect(() => {
    if (preference !== 'system') return;
    let query;
    try { query = window.matchMedia('(prefers-color-scheme: dark)'); } catch { return; }
    const update = () => setSystemPalette(query.matches ? 'ember' : 'light');
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, [preference]);

  return { preference, resolved, setTheme, themes: THEMES };
}
