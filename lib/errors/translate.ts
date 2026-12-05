import { ERROR_PATTERNS } from '@/lib/errors/errorPatterns';

export interface RawErrorInput {
  name?: string;
  message: string;
  line?: number | null;
  column?: number | null;
}

export interface TranslatedError {
  patternId: string;
  title: string;
  message: string;
  suggestion: string;
  line: number | null;
  rawError: string;
}

const VOID_HTML_TAGS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
]);

/**
 * Lightweight HTML tag balance check so beginners get instant, clear Thai feedback
 * when they forget a closing tag or miss `/` (e.g., `<h1>Title<h1>`).
 */
export function inspectHtmlIssues(html: string): RawErrorInput | null {
  if (!html.trim()) return null;

  const stack: Array<{ tag: string; line: number }> = [];
  const tagRegex = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][a-zA-Z0-9-]*)(?:\s[^<>]*?)?(\/?)>/g;

  let match: RegExpExecArray | null;
  while ((match = tagRegex.exec(html)) !== null) {
    const full = match[0];
    if (full.startsWith('<!--')) continue;

    const isClosing = match[1] === '/';
    const tag = (match[2] ?? '').toLowerCase();
    const isSelfClosing = match[3] === '/' || VOID_HTML_TAGS.has(tag);
    if (!tag || isSelfClosing) continue;

    const line = html.slice(0, match.index).split('\n').length;

    if (!isClosing) {
      // Common beginner mistake: writing `<h1>Text<h1>` instead of `<h1>Text</h1>`.
      const top = stack[stack.length - 1];
      if (top && top.tag === tag && /^h[1-6]$|^p$|^a$|^button$|^strong$|^em$/.test(tag)) {
        return {
          name: 'HTMLTagError',
          message: `__CQ_HTML_UNCLOSED__:${tag}`,
          line: top.line,
        };
      }
      stack.push({ tag, line });
    } else {
      const top = stack[stack.length - 1];
      if (!top) {
        return {
          name: 'HTMLTagError',
          message: `__CQ_HTML_EXTRA_CLOSE__:${tag}`,
          line,
        };
      }
      if (top.tag !== tag) {
        return {
          name: 'HTMLTagError',
          message: `__CQ_HTML_MISMATCH__:${top.tag}:${tag}`,
          line,
        };
      }
      stack.pop();
    }
  }

  const unclosed = stack[stack.length - 1];
  if (unclosed) {
    return {
      name: 'HTMLTagError',
      message: `__CQ_HTML_UNCLOSED__:${unclosed.tag}`,
      line: unclosed.line,
    };
  }

  return null;
}

export function inspectCssIssues(css: string): RawErrorInput | null {
  if (!css.trim()) return null;

  let depth = 0;
  let lastOpenLine = 1;
  const lines = css.split('\n');

  for (let i = 0; i < lines.length; i += 1) {
    const lineText = lines[i] ?? '';
    for (const ch of lineText) {
      if (ch === '{') {
        depth += 1;
        lastOpenLine = i + 1;
      } else if (ch === '}') {
        depth -= 1;
      }
    }
  }

  if (depth > 0) {
    return {
      name: 'CSSSyntaxError',
      message: '__CQ_CSS_UNCLOSED_BRACE__',
      line: lastOpenLine,
    };
  }

  return null;
}

export function translateError(input: RawErrorInput): TranslatedError {
  const line = input.line ?? null;
  const combined = `${input.name ? `${input.name}: ` : ''}${input.message}`;

  for (const pattern of ERROR_PATTERNS) {
    const match = combined.match(pattern.regex);
    if (match) {
      const formatted = pattern.format(match, line);
      return {
        patternId: pattern.id,
        title: formatted.title,
        message: formatted.message,
        suggestion: formatted.suggestion,
        line,
        rawError: combined,
      };
    }
  }

  const locationText = line ? `แถวบรรทัดที่ ${line}` : 'ในโค้ดของคุณ';
  return {
    patternId: 'fallback',
    title: 'น้องบิตเจอบั๊กตัวน้อย 🐛',
    message: `เกือบแล้ว! ลองตรวจดูโค้ด ${locationText} อีกทีนะ`,
    suggestion: 'ลองกดขอคำใบ้ด้านซ้าย หรือเช็กตัวสะกดและเครื่องหมายเปิด-ปิดให้ครบคู่',
    line,
    rawError: combined,
  };
}
