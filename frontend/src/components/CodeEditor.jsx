// components/CodeEditor.jsx - Python syntax-highlighted code editor
// Uses CodeMirror 6 with the One Dark theme and Python language support.
//
// DEV NOTE: If you add JavaScript support in the future, import
// @codemirror/lang-javascript and pass it as a prop based on selected language.

import { useEffect, useRef } from 'react'
import { EditorState } from '@codemirror/state'
import { EditorView, keymap, lineNumbers, highlightActiveLine } from '@codemirror/view'
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands'
import { syntaxHighlighting, defaultHighlightStyle, bracketMatching } from '@codemirror/language'
import { python } from '@codemirror/lang-python'
import { oneDark } from '@codemirror/theme-one-dark'

const ecoTheme = EditorView.theme({
  '&': {
    backgroundColor: '#030c06',
    color: '#e8f5e9',
    height: '100%',
    fontFamily: "'JetBrains Mono', monospace",
    fontSize: '13px',
  },
  '.cm-content': { padding: '16px 0', caretColor: '#22c55e' },
  '.cm-cursor': { borderLeftColor: '#22c55e', borderLeftWidth: '2px' },
  '.cm-gutters': {
    backgroundColor: '#0a1a0e',
    color: '#3d6b47',
    border: 'none',
    borderRight: '1px solid #1a3d1f',
  },
  '.cm-activeLineGutter': { backgroundColor: '#0f2414' },
  '.cm-activeLine': { backgroundColor: 'rgba(34, 197, 94, 0.04)' },
  '.cm-selectionBackground, ::selection': { backgroundColor: 'rgba(34, 197, 94, 0.15) !important' },
  '&.cm-focused .cm-selectionBackground': { backgroundColor: 'rgba(34, 197, 94, 0.2) !important' },
  '.cm-line': { padding: '0 16px' },
}, { dark: true })

export default function CodeEditor({ value, onChange, placeholder }) {
  const containerRef = useRef(null)
  const editorRef = useRef(null)
  const valueRef = useRef(value)
  valueRef.current = value

  useEffect(() => {
    if (!containerRef.current) return

    const startState = EditorState.create({
      doc: value || '',
      extensions: [
        lineNumbers(),
        highlightActiveLine(),
        history(),
        bracketMatching(),
        python(),
        oneDark,
        ecoTheme,
        syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
        keymap.of([...defaultKeymap, ...historyKeymap]),
        EditorView.lineWrapping,
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            const newValue = update.state.doc.toString()
            valueRef.current = newValue
            onChange?.(newValue)
          }
        }),
        EditorView.contentAttributes.of({ 'aria-label': 'Python code editor' }),
      ],
    })

    const view = new EditorView({ state: startState, parent: containerRef.current })
    editorRef.current = view

    return () => view.destroy()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Sync external value changes (e.g. when file is uploaded)
  useEffect(() => {
    const editor = editorRef.current
    if (!editor) return
    const currentDoc = editor.state.doc.toString()
    if (value !== currentDoc) {
      editor.dispatch({
        changes: { from: 0, to: currentDoc.length, insert: value || '' },
      })
    }
  }, [value])

  return (
    <div className="relative w-full h-full rounded-xl overflow-hidden border border-eco-border">
      {/* Language badge */}
      <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5 glass px-2.5 py-1 rounded-md">
        <div className="w-2 h-2 rounded-full bg-eco-green" />
        <span className="font-mono text-xs text-eco-green">Python 3</span>
      </div>

      {/* Empty state placeholder */}
      {!value && (
        <div className="absolute inset-0 flex items-start pointer-events-none z-[1] pt-4 pl-14">
          <span className="font-mono text-sm text-eco-border">
            {placeholder || '# Paste your Python code here...'}
          </span>
        </div>
      )}

      <div ref={containerRef} className="h-full" />
    </div>
  )
}
