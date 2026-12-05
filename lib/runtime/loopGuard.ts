import { parse, type Node } from 'acorn';

export const DEFAULT_MAX_LOOP_ITERATIONS = 10_000;
export const INFINITE_LOOP_ERROR_CODE = '__CQ_INFINITE_LOOP__';

export interface LoopGuardSuccess {
  ok: true;
  code: string;
  loopsGuarded: number;
}

export interface LoopGuardSyntaxError {
  ok: false;
  error: {
    name: string;
    message: string;
    line: number | null;
    column: number | null;
  };
}

export type LoopGuardResult = LoopGuardSuccess | LoopGuardSyntaxError;

interface AcornNodeWithBody extends Node {
  type: string;
  body?: AcornNodeWithBody | AcornNodeWithBody[];
  [key: string]: unknown;
}

interface TextEdit {
  start: number;
  end: number;
  text: string;
}

const LOOP_NODE_TYPES = new Set([
  'WhileStatement',
  'DoWhileStatement',
  'ForStatement',
  'ForInStatement',
  'ForOfStatement',
]);

function walkAst(node: unknown, visit: (current: AcornNodeWithBody) => void): void {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const item of node) {
      walkAst(item, visit);
    }
    return;
  }

  const record = node as AcornNodeWithBody;
  if (typeof record.type === 'string') {
    visit(record);
  }

  for (const key of Object.keys(record)) {
    if (key === 'start' || key === 'end' || key === 'loc' || key === 'type') continue;
    const child = record[key];
    if (child && typeof child === 'object') {
      walkAst(child, visit);
    }
  }
}

export function guardInfiniteLoops(
  code: string,
  maxIterations: number = DEFAULT_MAX_LOOP_ITERATIONS,
): LoopGuardResult {
  if (!code.trim()) {
    return { ok: true, code, loopsGuarded: 0 };
  }

  let ast: Node;
  try {
    ast = parse(code, {
      ecmaVersion: 'latest',
      sourceType: 'script',
      locations: true,
    });
  } catch (err: unknown) {
    const syntaxErr = err as {
      name?: string;
      message?: string;
      loc?: { line?: number; column?: number };
    };
    return {
      ok: false,
      error: {
        name: syntaxErr.name ?? 'SyntaxError',
        message: syntaxErr.message ?? 'Unexpected syntax',
        line: syntaxErr.loc?.line ?? null,
        column: syntaxErr.loc?.column ?? null,
      },
    };
  }

  const checkStatement = `if(++__cqLoopCount>${maxIterations}){throw new Error('${INFINITE_LOOP_ERROR_CODE}');}`;
  const edits: TextEdit[] = [];

  walkAst(ast, (node) => {
    if (!LOOP_NODE_TYPES.has(node.type)) return;
    const body = node.body;
    if (!body || Array.isArray(body)) return;

    if (body.type === 'BlockStatement') {
      // Insert right after the opening `{` so original line numbers remain intact.
      edits.push({
        start: body.start + 1,
        end: body.start + 1,
        text: ` ${checkStatement} `,
      });
    } else {
      // Wrap single-statement loop body in a block on the same lines.
      edits.push({
        start: body.start,
        end: body.start,
        text: `{ ${checkStatement} `,
      });
      edits.push({
        start: body.end,
        end: body.end,
        text: ' }',
      });
    }
  });

  if (edits.length === 0) {
    return { ok: true, code, loopsGuarded: 0 };
  }

  // Apply edits from end to start so character offsets stay valid.
  edits.sort((a, b) => b.start - a.start || b.end - a.end);

  let transformed = code;
  for (const edit of edits) {
    transformed = transformed.slice(0, edit.start) + edit.text + transformed.slice(edit.end);
  }

  // Prepend counter inline on line 1 (no newline) to preserve exact line numbers.
  const guarded = `let __cqLoopCount=0; ${transformed}`;
  const loopsGuarded = edits.filter((e) => e.text.includes('__cqLoopCount')).length;

  return {
    ok: true,
    code: guarded,
    loopsGuarded,
  };
}
