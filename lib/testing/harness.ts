import type { LessonTestCase } from '@/lib/content/schema';

export interface TestExecutionResult {
  name: string;
  passed: boolean;
  failMessage: string;
  error?: string;
}

export interface HarnessDomHelpers {
  count: (selector: string) => number;
  text: (selector: string) => string;
  style: (selector: string, prop: string) => string;
  attr: (selector: string, name: string) => string | null;
  value: (selector: string) => string;
  hasClass: (selector: string, className: string) => boolean;
  click: (selector: string) => boolean;
  input: (selector: string, value: string) => boolean;
}

export interface HarnessSource {
  html: string;
  css: string;
  js: string;
}

export function createDomHelpers(doc: Document, win: Window): HarnessDomHelpers {
  return {
    count(selector: string): number {
      return doc.querySelectorAll(selector).length;
    },
    text(selector: string): string {
      return doc.querySelector(selector)?.textContent ?? '';
    },
    style(selector: string, prop: string): string {
      const el = doc.querySelector(selector);
      if (!el) return '';
      return win.getComputedStyle(el).getPropertyValue(prop).trim();
    },
    attr(selector: string, name: string): string | null {
      const el = doc.querySelector(selector);
      if (!el) return null;
      return el.getAttribute(name);
    },
    value(selector: string): string {
      const el = doc.querySelector(selector) as HTMLInputElement | HTMLTextAreaElement | null;
      return el && 'value' in el ? String(el.value ?? '') : '';
    },
    hasClass(selector: string, className: string): boolean {
      const el = doc.querySelector(selector);
      return Boolean(el?.classList.contains(className));
    },
    click(selector: string): boolean {
      const el = doc.querySelector(selector) as HTMLElement | null;
      if (!el) return false;
      el.click();
      return true;
    },
    input(selector: string, value: string): boolean {
      const el = doc.querySelector(selector) as HTMLInputElement | HTMLTextAreaElement | null;
      if (!el || !('value' in el)) return false;
      el.value = value;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    },
  };
}

export function evaluateAssertionInContext(
  assertion: string,
  context: {
    dom: HarnessDomHelpers;
    logs: string[];
    run: (fnName: string, ...args: unknown[]) => unknown;
    source: HarnessSource;
  },
): boolean {
  const consoleHelper = {
    logs: () => [...context.logs],
  };

  const evaluator = new Function(
    'dom',
    'console',
    'run',
    'source',
    `"use strict"; return Boolean(${assertion});`,
  );

  return Boolean(evaluator(context.dom, consoleHelper, context.run, context.source));
}

export function runTestsInDocument(
  doc: Document,
  win: Window,
  tests: LessonTestCase[],
  options: {
    logs?: string[];
    source: HarnessSource;
  },
): TestExecutionResult[] {
  const dom = createDomHelpers(doc, win);
  const logs = options.logs ?? [];
  const run = (fnName: string, ...args: unknown[]): unknown => {
    const fn = (win as unknown as Record<string, unknown>)[fnName];
    if (typeof fn !== 'function') {
      throw new Error(`${fnName} is not defined`);
    }
    return (fn as (...callArgs: unknown[]) => unknown)(...args);
  };

  return tests.map((testCase) => {
    try {
      const passed = evaluateAssertionInContext(testCase.assert, {
        dom,
        logs,
        run,
        source: options.source,
      });
      return {
        name: testCase.name,
        passed,
        failMessage: testCase.failMessage,
      };
    } catch (err: unknown) {
      return {
        name: testCase.name,
        passed: false,
        failMessage: testCase.failMessage,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  });
}

function escapeForInlineScript(value: unknown): string {
  return JSON.stringify(value).replace(/<\//g, '<\\/');
}

/**
 * Generates the self-contained harness script injected into `<iframe sandbox="allow-scripts">`.
 */
export function buildIframeHarnessBootstrap(params: {
  runId: string;
  tests: LessonTestCase[];
  runTests: boolean;
  source: HarnessSource;
}): string {
  const payload = escapeForInlineScript(params);

  return `
(function() {
  const __cqConfig = ${payload};
  const __cqLogs = [];

  function __cqSerialize(arg) {
    if (typeof arg === 'string') return arg;
    try {
      return JSON.stringify(arg);
    } catch {
      return String(arg);
    }
  }

  function __cqPost(type, data) {
    try {
      window.parent.postMessage(Object.assign({ __cq: true, runId: __cqConfig.runId, type: type }, data), '*');
    } catch {
      // Ignore postMessage failures when iframe is detaching
    }
  }

  ['log', 'warn', 'error'].forEach(function(level) {
    const original = console[level];
    console[level] = function() {
      const args = Array.prototype.slice.call(arguments).map(__cqSerialize);
      const message = args.join(' ');
      __cqLogs.push(message);
      __cqPost('console', { level: level, message: message });
      if (typeof original === 'function') {
        original.apply(console, arguments);
      }
    };
  });

  window.addEventListener('error', function(event) {
    __cqPost('error', {
      name: (event.error && event.error.name) || 'Error',
      message: event.message || (event.error && event.error.message) || 'Runtime error',
      line: typeof event.lineno === 'number' && event.lineno > 0 ? event.lineno : null,
      column: typeof event.colno === 'number' && event.colno > 0 ? event.colno : null
    });
  });

  window.addEventListener('unhandledrejection', function(event) {
    const reason = event.reason;
    __cqPost('error', {
      name: (reason && reason.name) || 'Error',
      message: (reason && reason.message) || String(reason || 'Unhandled promise rejection'),
      line: null,
      column: null
    });
  });

  let __cqTestsRan = false;

  window.__cqRunTests = function() {
    if (__cqTestsRan) return;
    __cqTestsRan = true;

    if (!__cqConfig.runTests) {
      __cqPost('ready', { logs: __cqLogs });
      return;
    }

    const dom = {
      count: function(sel) { return document.querySelectorAll(sel).length; },
      text: function(sel) {
        const el = document.querySelector(sel);
        return el ? (el.textContent || '') : '';
      },
      style: function(sel, prop) {
        const el = document.querySelector(sel);
        if (!el) return '';
        return window.getComputedStyle(el).getPropertyValue(prop).trim();
      },
      attr: function(sel, name) {
        const el = document.querySelector(sel);
        return el ? el.getAttribute(name) : null;
      },
      value: function(sel) {
        const el = document.querySelector(sel);
        return el && 'value' in el ? String(el.value || '') : '';
      },
      hasClass: function(sel, className) {
        const el = document.querySelector(sel);
        return Boolean(el && el.classList && el.classList.contains(className));
      },
      click: function(sel) {
        const el = document.querySelector(sel);
        if (!el || typeof el.click !== 'function') return false;
        el.click();
        return true;
      },
      input: function(sel, value) {
        const el = document.querySelector(sel);
        if (!el || !('value' in el)) return false;
        el.value = value;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
      }
    };

    const consoleHelper = {
      logs: function() { return __cqLogs.slice(); }
    };

    const run = function(fnName) {
      const args = Array.prototype.slice.call(arguments, 1);
      const fn = window[fnName];
      if (typeof fn !== 'function') {
        throw new Error(fnName + ' is not defined');
      }
      return fn.apply(window, args);
    };

    const results = __cqConfig.tests.map(function(testCase) {
      try {
        const fn = new Function('dom', 'console', 'run', 'source', '"use strict"; return Boolean(' + testCase.assert + ');');
        const passed = Boolean(fn(dom, consoleHelper, run, __cqConfig.source));
        return {
          name: testCase.name,
          passed: passed,
          failMessage: testCase.failMessage
        };
      } catch (err) {
        return {
          name: testCase.name,
          passed: false,
          failMessage: testCase.failMessage,
          error: err && err.message ? err.message : String(err)
        };
      }
    });

    __cqPost('result', {
      results: results,
      logs: __cqLogs
    });
  };
})();
`;
}
