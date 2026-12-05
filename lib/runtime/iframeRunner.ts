import type { LessonTestCase } from '@/lib/content/schema';
import { guardInfiniteLoops } from '@/lib/runtime/loopGuard';
import {
  buildIframeHarnessBootstrap,
  type HarnessSource,
  type TestExecutionResult,
} from '@/lib/testing/harness';

export const SANDBOX_TIMEOUT_MS = 3_000;
export const PREVIEW_DEBOUNCE_MS = 250;

export interface RuntimeConsoleEntry {
  level: 'log' | 'warn' | 'error';
  message: string;
}

export interface RuntimeErrorInfo {
  name: string;
  message: string;
  line: number | null;
  column: number | null;
}

export interface SandboxBuildResult {
  srcdoc: string;
  syntaxError: RuntimeErrorInfo | null;
  source: HarnessSource;
}

export interface SandboxMessagePayload {
  __cq: true;
  runId: string;
  type: 'console' | 'error' | 'result' | 'ready';
  level?: 'log' | 'warn' | 'error';
  message?: string;
  name?: string;
  line?: number | null;
  column?: number | null;
  results?: TestExecutionResult[];
  logs?: string[];
}

export function extractSourceFiles(files: Record<string, string>): HarnessSource {
  return {
    html: files['index.html'] ?? '',
    css: files['style.css'] ?? files['styles.css'] ?? '',
    js: files['script.js'] ?? files['index.js'] ?? files['main.js'] ?? '',
  };
}

export function isSandboxMessage(data: unknown): data is SandboxMessagePayload {
  if (!data || typeof data !== 'object') return false;
  const record = data as Record<string, unknown>;
  return (
    record.__cq === true && typeof record.runId === 'string' && typeof record.type === 'string'
  );
}

export function buildSandboxSrcdoc(
  files: Record<string, string>,
  options: {
    runId: string;
    tests?: LessonTestCase[];
    runTests?: boolean;
  },
): SandboxBuildResult {
  const source = extractSourceFiles(files);
  const guarded = guardInfiniteLoops(source.js);
  const safeJs = guarded.ok ? guarded.code : '';
  const syntaxError: RuntimeErrorInfo | null = guarded.ok ? null : guarded.error;

  const harnessBootstrap = buildIframeHarnessBootstrap({
    runId: options.runId,
    tests: options.tests ?? [],
    runTests: Boolean(options.runTests),
    source,
  });

  const escapedUserJs = safeJs.replace(/<\/script/gi, '<\\/script');
  const escapedCss = source.css.replace(/<\/style/gi, '<\\/style');

  const srcdoc = `<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <style>
    body {
      font-family: 'Noto Sans Thai', system-ui, -apple-system, sans-serif;
      margin: 0;
      padding: 20px;
      background: #ffffff;
      color: #1e1b2e;
      line-height: 1.6;
    }
    h1 { font-size: 1.75rem; margin: 0 0 0.5rem; }
    h2 { font-size: 1.35rem; margin: 0 0 0.5rem; }
    p { margin: 0 0 0.75rem; }
  </style>
  <style>${escapedCss}</style>
  <script>${harnessBootstrap}</script>
</head>
<body>
${source.html}
${
  safeJs.trim()
    ? `<script>
try {
${escapedUserJs}
} catch (err) {
  window.parent.postMessage({
    __cq: true,
    runId: ${JSON.stringify(options.runId)},
    type: 'error',
    name: (err && err.name) || 'Error',
    message: (err && err.message) || String(err),
    line: null,
    column: null
  }, '*');
}
</script>`
    : ''
}
<script>
window.addEventListener('DOMContentLoaded', function() {
  if (typeof window.__cqRunTests === 'function') {
    window.__cqRunTests();
  }
});
if (document.readyState !== 'loading' && typeof window.__cqRunTests === 'function') {
  window.__cqRunTests();
}
</script>
</body>
</html>`;

  return {
    srcdoc,
    syntaxError,
    source,
  };
}
