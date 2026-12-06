/**
 * @file Editor.jsx
 * @description CodeMirror 6 editor component with error line highlighting
 * @author vintagedon
 * @license MIT
 * @see https://github.com/radioastronomyio/ops-toolbox
 */

import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { markdown } from '@codemirror/lang-markdown';
import { bracketMatching, HighlightStyle, indentOnInput, syntaxHighlighting } from '@codemirror/language';
import { Compartment, EditorState, StateEffect, StateField } from '@codemirror/state';
import { color, oneDarkHighlightStyle, oneDarkTheme } from '@codemirror/theme-one-dark';
import { Decoration, EditorView, highlightActiveLine, keymap, lineNumbers } from '@codemirror/view';
import { useEffect, useRef } from 'react';

// Preserve CodeMirror's token classifications without its dark-only palette.
// Reusing public style/color exports avoids importing transitive parser packages.
const syntaxColors = new Map([
  [color.violet, 'var(--color-accent-brand)'],
  [color.coral, 'var(--color-accent-brand)'],
  [color.malibu, 'var(--color-accent-brand)'],
  [color.whiskey, 'var(--color-text-secondary)'],
  [color.chalky, 'var(--color-text-secondary)'],
  [color.cyan, 'var(--color-accent-brand)'],
  [color.sage, 'var(--color-text-secondary)'],
  [color.ivory, 'var(--color-text-primary)'],
  [color.stone, 'var(--color-text-muted)'],
  [color.invalid, 'var(--ops-status-error-text)'],
]);
const semanticHighlightStyle = HighlightStyle.define(oneDarkHighlightStyle.specs.map(spec => ({
  ...spec,
  ...(spec.color ? { color: syntaxColors.get(spec.color) ?? 'var(--color-text-primary)' } : {}),
})));

// Effects for dynamic updates
const errorLineEffect = StateEffect.define();

const errorLineDecoration = Decoration.line({
  attributes: { class: 'cm-error-line' }
});

const errorLineField = StateField.define({
  create() {
    return Decoration.none;
  },
  update(decorations, tr) {
    decorations = decorations.map(tr.changes);
    for (const e of tr.effects) {
      if (e.is(errorLineEffect)) {
        if (e.value === null) {
          decorations = Decoration.none;
        } else {
          try {
            const line = tr.state.doc.line(e.value);
            decorations = Decoration.set([errorLineDecoration.range(line.from)]);
          } catch (err) {
            decorations = Decoration.none;
          }
        }
      }
    }
    return decorations;
  },
  provide: f => EditorView.decorations.from(f)
});

const Editor = ({ value, onChange, theme = 'dark', errorLine = null }) => {
  const editorRef = useRef(null);
  const viewRef = useRef(null);
  const themeCompartment = useRef(new Compartment());

  useEffect(() => {
    if (!editorRef.current) return;

    const state = EditorState.create({
      doc: value,
      extensions: [
        lineNumbers(),
        highlightActiveLine(),
        history(),
        bracketMatching(),
        indentOnInput(),
        markdown(),
        keymap.of([...defaultKeymap, ...historyKeymap]),
        errorLineField,
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChange(update.state.doc.toString());
          }
        }),
        syntaxHighlighting(semanticHighlightStyle),
        themeCompartment.current.of(theme === 'dark' ? oneDarkTheme : []),
        EditorView.theme({
          "&": {
            height: "100%",
            fontSize: "14px"
          },
          ".cm-scroller": {
            fontFamily: "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, monospace",
            lineHeight: "1.6"
          },
          ".cm-gutters": {
            backgroundColor: "transparent",
            borderRight: "1px solid #334155",
            color: "#94a3b8",
            minWidth: "40px"
          }
        })
      ]
    });

    const view = new EditorView({
      state,
      parent: editorRef.current
    });

    viewRef.current = view;

    return () => {
      view.destroy();
    };
  }, []);

  // Sync external value changes
  useEffect(() => {
    if (viewRef.current && value !== viewRef.current.state.doc.toString()) {
      viewRef.current.dispatch({
        changes: { from: 0, to: viewRef.current.state.doc.length, insert: value }
      });
    }
  }, [value]);

  // Sync theme changes
  useEffect(() => {
    if (viewRef.current) {
      viewRef.current.dispatch({
        effects: themeCompartment.current.reconfigure(theme === 'dark' ? oneDarkTheme : [])
      });
    }
  }, [theme]);

  // Sync error line highlighting
  useEffect(() => {
    if (viewRef.current) {
      viewRef.current.dispatch({
        effects: errorLineEffect.of(errorLine)
      });

      if (errorLine !== null) {
        try {
          const line = viewRef.current.state.doc.line(errorLine);
          viewRef.current.dispatch({
            effects: EditorView.scrollIntoView(line.from, { y: 'center' })
          });
        } catch (err) {
          // Ignore invalid line numbers
        }
      }
    }
  }, [errorLine]);

  return <div ref={editorRef} style={{ height: '100%', width: '100%' }} />;
};

export default Editor;
