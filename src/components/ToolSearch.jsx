/** @file ToolSearch.jsx — Keyboard-accessible command-style tool discovery. @license MIT */
import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

/** Shared shortcut guard also used by the workspace when the index is elsewhere. */
export function isEditableTarget(target) {
  return target instanceof Element && Boolean(target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])'));
}
/** Keep global search out of editable controls and the open settings interaction. */
export function shouldIgnoreSearchShortcut(event) {
  return event.key !== '/' || event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey || isEditableTarget(event.target) || Boolean(document.getElementById('display-settings-panel'));
}
export default function ToolSearch({ query, onQueryChange, firstPath, autoFocus = false }) {
  const input = useRef(null);
  const navigate = useNavigate();
  useEffect(() => {
    if (autoFocus) input.current?.focus();
    const shortcut = event => {
      if (shouldIgnoreSearchShortcut(event)) return;
      event.preventDefault(); input.current?.focus();
    };
    document.addEventListener('keydown', shortcut);
    return () => document.removeEventListener('keydown', shortcut);
  }, [autoFocus]);
  return <div className="flex items-center gap-3 border border-border rounded-md bg-surface-1 px-3 py-3 focus-within:ring-2 focus-within:ring-accent">
    <span className="font-mono text-accent" aria-hidden="true">&gt;_</span>
    <label htmlFor="tool-search" className="sr-only">Search tools</label>
    <input id="tool-search" data-tool-search ref={input} type="search" value={query}
      onChange={event => onQueryChange(event.target.value)}
      onKeyDown={event => {
        if (event.nativeEvent.isComposing) return;
        if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); onQueryChange(''); }
        if (event.key === 'Enter') { event.preventDefault(); if (firstPath) navigate(firstPath); }
      }}
      placeholder="Search tools by name, task or category"
      className="min-w-0 w-full bg-transparent text-text-primary placeholder:text-text-muted font-mono text-sm" />
    <kbd className="hidden sm:block text-text-muted text-xs border border-border px-1.5 rounded-sm" aria-hidden="true">/</kbd>
  </div>;
}
