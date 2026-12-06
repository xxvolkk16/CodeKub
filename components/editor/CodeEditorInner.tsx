'use client';

import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import { autocompletion, closeBrackets, closeBracketsKeymap } from '@codemirror/autocomplete';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { css } from '@codemirror/lang-css';
import { html } from '@codemirror/lang-html';
import { javascript } from '@codemirror/lang-javascript';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { Compartment, EditorState, StateEffect, StateField } from '@codemirror/state';
import {
  Decoration,
  type DecorationSet,
  EditorView,
  highlightActiveLine,
  keymap,
  lineNumbers,
} from '@codemirror/view';
import { tags } from '@lezer/highlight';

export interface CodeEditorHandle {
  insertText: (snippet: string) => void;
  focus: () => void;
}

export interface CodeEditorInnerProps {
  value: string;
  language: 'html' | 'css' | 'js';
  onChange: (nextValue: string) => void;
  fontSize: number;
  highlightLine?: number | null;
  ariaLabel: string;
  readOnly?: boolean;
}

const setHighlightedLineEffect = StateEffect.define<number | null>();

const highlightedLineField = StateField.define<DecorationSet>({
  create() {
    return Decoration.none;
  },
  update(decorations, tr) {
    let next = decorations.map(tr.changes);
    for (const effect of tr.effects) {
      if (effect.is(setHighlightedLineEffect)) {
        const lineNum = effect.value;
        if (lineNum && lineNum >= 1 && lineNum <= tr.state.doc.lines) {
          const line = tr.state.doc.line(lineNum);
          next = Decoration.set([
            Decoration.line({
              attributes: { class: 'cm-cq-issue-line' },
            }).range(line.from),
          ]);
        } else {
          next = Decoration.none;
        }
      }
    }
    return next;
  },
  provide: (field) => EditorView.decorations.from(field),
});

const codeKubHighlight = HighlightStyle.define([
  { tag: tags.tagName, color: '#A89BFF', fontWeight: '600' },
  { tag: tags.angleBracket, color: '#C8C2DE' },
  { tag: tags.attributeName, color: '#FDCB6E' },
  { tag: tags.attributeValue, color: '#7DF0D4' },
  { tag: tags.string, color: '#7DF0D4' },
  { tag: tags.keyword, color: '#FF9FF3', fontWeight: '600' },
  { tag: tags.number, color: '#FDCB6E' },
  { tag: tags.comment, color: '#9D96B8', fontStyle: 'italic' },
  { tag: tags.variableName, color: '#FFF9F0' },
  { tag: tags.propertyName, color: '#82E9DE' },
]);

function getLanguageExtension(language: 'html' | 'css' | 'js') {
  if (language === 'css') return css();
  if (language === 'js') return javascript();
  return html();
}

function buildEditorTheme(fontSize: number) {
  return EditorView.theme(
    {
      '&': {
        backgroundColor: '#1E1B2E',
        color: '#FFF9F0',
        fontSize: `${fontSize}px`,
        fontFamily: 'var(--font-mono), "JetBrains Mono", ui-monospace, monospace',
        height: '260px',
        maxHeight: '260px',
      },
      '.cm-scroller': {
        height: '100%',
        overflow: 'auto',
      },
      '.cm-content': {
        padding: '14px 0',
        lineHeight: '1.7',
        caretColor: '#FDCB6E',
      },
      '.cm-gutters': {
        backgroundColor: '#171426',
        color: '#9D96B8',
        borderRight: '1px solid #352F52',
        paddingRight: '6px',
      },
      '.cm-activeLine': {
        backgroundColor: 'rgba(108, 92, 231, 0.16)',
      },
      '.cm-activeLineGutter': {
        backgroundColor: 'rgba(108, 92, 231, 0.25)',
        color: '#FFF9F0',
      },
      '.cm-cq-issue-line': {
        backgroundColor: 'rgba(253, 203, 110, 0.22)',
        borderLeft: '3px solid #FDCB6E',
      },
      '&.cm-focused': {
        outline: 'none',
      },
      '.cm-selectionBackground, ::selection': {
        backgroundColor: 'rgba(108, 92, 231, 0.45) !important',
      },
    },
    { dark: true },
  );
}

const CodeEditorInner = forwardRef<CodeEditorHandle, CodeEditorInnerProps>(function CodeEditorInner(
  { value, language, onChange, fontSize, highlightLine = null, ariaLabel, readOnly = false },
  ref,
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  const languageCompartmentRef = useRef(new Compartment());
  const themeCompartmentRef = useRef(new Compartment());
  const readOnlyCompartmentRef = useRef(new Compartment());

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useImperativeHandle(ref, () => ({
    insertText(snippet: string) {
      const view = viewRef.current;
      if (!view) return;
      const selection = view.state.selection.main;
      view.dispatch({
        changes: { from: selection.from, to: selection.to, insert: snippet },
        selection: { anchor: selection.from + snippet.length },
      });
      view.focus();
    },
    focus() {
      viewRef.current?.focus();
    },
  }));

  useEffect(() => {
    const parent = containerRef.current;
    if (!parent) return;

    const languageCompartment = languageCompartmentRef.current;
    const themeCompartment = themeCompartmentRef.current;
    const readOnlyCompartment = readOnlyCompartmentRef.current;

    const state = EditorState.create({
      doc: value,
      extensions: [
        lineNumbers(),
        highlightActiveLine(),
        history(),
        closeBrackets(),
        autocompletion(),
        syntaxHighlighting(codeKubHighlight),
        highlightedLineField,
        keymap.of([...closeBracketsKeymap, ...defaultKeymap, ...historyKeymap]),
        languageCompartment.of(getLanguageExtension(language)),
        themeCompartment.of(buildEditorTheme(fontSize)),
        readOnlyCompartment.of(EditorState.readOnly.of(readOnly)),
        EditorView.lineWrapping,
        EditorView.contentAttributes.of({ 'aria-label': ariaLabel }),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChangeRef.current(update.state.doc.toString());
          }
        }),
      ],
    });

    const view = new EditorView({ state, parent });
    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // Mount editor once per component instance; dynamic updates handled via effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const currentDoc = view.state.doc.toString();
    if (currentDoc !== value) {
      view.dispatch({
        changes: { from: 0, to: currentDoc.length, insert: value },
      });
    }
  }, [value]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: languageCompartmentRef.current.reconfigure(getLanguageExtension(language)),
    });
  }, [language]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: themeCompartmentRef.current.reconfigure(buildEditorTheme(fontSize)),
    });
  }, [fontSize]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: readOnlyCompartmentRef.current.reconfigure(EditorState.readOnly.of(readOnly)),
    });
  }, [readOnly]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: setHighlightedLineEffect.of(highlightLine ?? null),
    });
  }, [highlightLine]);

  return (
    <div
      ref={containerRef}
      data-testid="codemirror-editor"
      className="h-[260px] max-h-[260px] w-full overflow-hidden rounded-b-[12px]"
    />
  );
});

export default CodeEditorInner;
