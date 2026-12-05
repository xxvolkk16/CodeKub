'use client';

import { useRef } from 'react';
import { CodeEditor } from '@/components/editor/CodeEditor';
import type { CodeEditorHandle } from '@/components/editor/CodeEditorInner';
import { MobileToolbox } from '@/components/editor/MobileToolbox';
import type { Lesson } from '@/lib/content/schema';

export interface CodeChallengeProps {
  lesson: Lesson;
  files: Record<string, string>;
  activeFile: string;
  onActiveFileChange: (filename: string) => void;
  onCodeChange: (filename: string, nextValue: string) => void;
  highlightLine?: number | null;
}

function inferLanguage(filename: string): 'html' | 'css' | 'js' {
  if (filename.endsWith('.css')) return 'css';
  if (filename.endsWith('.js') || filename.endsWith('.ts')) return 'js';
  return 'html';
}

export function CodeChallenge({
  lesson,
  files,
  activeFile,
  onActiveFileChange,
  onCodeChange,
  highlightLine = null,
}: CodeChallengeProps) {
  const editorRef = useRef<CodeEditorHandle | null>(null);
  const filenames = Object.keys(files);

  return (
    <div className="space-y-3">
      {filenames.length > 1 && (
        <div className="flex flex-wrap gap-2" role="tablist">
          {filenames.map((name) => (
            <button
              key={name}
              type="button"
              role="tab"
              aria-selected={name === activeFile}
              onClick={() => onActiveFileChange(name)}
              className={`min-h-[44px] cursor-pointer rounded-[10px] border-2 px-3 py-1.5 font-mono text-sm font-semibold ${
                name === activeFile
                  ? 'border-primary bg-primary-soft text-primary-ink'
                  : 'border-border bg-surface text-muted-foreground hover:text-foreground'
              }`}
            >
              {name}
            </button>
          ))}
        </div>
      )}

      <CodeEditor
        ref={editorRef}
        filename={activeFile}
        value={files[activeFile] ?? ''}
        language={inferLanguage(activeFile)}
        onChange={(nextValue) => onCodeChange(activeFile, nextValue)}
        highlightLine={highlightLine}
      />

      <MobileToolbox
        snippets={lesson.snippets}
        onInsert={(snippet) => editorRef.current?.insertText(snippet)}
      />
    </div>
  );
}
