import { describe, expect, it } from 'vitest';
import { ERROR_PATTERNS } from '@/lib/errors/errorPatterns';
import { inspectCssIssues, inspectHtmlIssues, translateError } from '@/lib/errors/translate';

describe('Thai beginner-friendly error translator', () => {
  it('provides at least 16 HTML/CSS/JS error patterns', () => {
    expect(ERROR_PATTERNS.length).toBeGreaterThanOrEqual(16);
  });

  it('translates common JS runtime and syntax errors with line guidance', () => {
    const cases = [
      { message: 'price is not defined', line: 3, expectedId: 'js-not-defined', contains: 'price' },
      {
        message: "Unexpected token '}'",
        line: 5,
        expectedId: 'js-unexpected-brace',
        contains: 'บรรทัดที่ 5',
      },
      {
        message: "Cannot read properties of null (reading 'textContent')",
        line: 7,
        expectedId: 'js-read-null',
        contains: 'textContent',
      },
      {
        message: 'Assignment to constant variable.',
        line: 2,
        expectedId: 'js-const-assignment',
        contains: 'const',
      },
      {
        message: 'shop.open is not a function',
        line: 4,
        expectedId: 'js-not-a-function',
        contains: 'shop.open',
      },
      {
        message: '__CQ_INFINITE_LOOP__',
        line: 6,
        expectedId: 'infinite-loop',
        contains: '10,000',
      },
      {
        message: '__CQ_TIMEOUT__',
        line: null,
        expectedId: 'execution-timeout',
        contains: '3 วินาที',
      },
    ];

    for (const testCase of cases) {
      const result = translateError({ message: testCase.message, line: testCase.line });
      expect(result.patternId).toBe(testCase.expectedId);
      expect(result.title + result.message + result.suggestion).toContain(testCase.contains);
      expect(result.title).not.toContain('ผิด');
      expect(result.message).not.toContain('ผิด');
      expect(result.suggestion).not.toContain('ผิด');
    }
  });

  it('detects unclosed HTML tags and CSS braces accurately', () => {
    const htmlIssue = inspectHtmlIssues('<h1>ร้านขนมป้าแดง<h1>\n<p>เปิดทุกวัน</p>');
    expect(htmlIssue).not.toBeNull();
    const translatedHtml = translateError(htmlIssue!);
    expect(translatedHtml.patternId).toBe('html-unclosed-tag');
    expect(translatedHtml.line).toBe(1);
    expect(translatedHtml.suggestion).toContain('</h1>');

    const cssIssue = inspectCssIssues('h1 {\n  color: purple;\n');
    expect(cssIssue).not.toBeNull();
    const translatedCss = translateError(cssIssue!);
    expect(translatedCss.patternId).toBe('css-unclosed-brace');
  });

  it('falls back to friendly Thai guidance without the word "ผิด"', () => {
    const result = translateError({ message: 'SomeUnknownRareError XYZ', line: 9 });
    expect(result.patternId).toBe('fallback');
    expect(result.message).toContain('บรรทัดที่ 9');
    expect(result.title + result.message + result.suggestion).not.toContain('ผิด');
  });
});
