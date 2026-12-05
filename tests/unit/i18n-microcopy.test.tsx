import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Button } from '@/components/ui/button';
import thMessages from '@/messages/th.json';

function collectStrings(value: unknown, prefix = ''): Array<{ path: string; text: string }> {
  if (typeof value === 'string') {
    return [{ path: prefix, text: value }];
  }
  if (value && typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) =>
      collectStrings(child, prefix ? `${prefix}.${key}` : key),
    );
  }
  return [];
}

describe('Thai i18n microcopy guidelines', () => {
  const entries = collectStrings(thMessages);

  it('contains non-empty Thai UI copy across messages/th.json', () => {
    expect(entries.length).toBeGreaterThan(20);
    for (const entry of entries) {
      expect(entry.text.trim().length, `Empty message at ${entry.path}`).toBeGreaterThan(0);
    }
  });

  it('never uses the forbidden punitive word "ผิด" in UI copy', () => {
    const violations = entries.filter((entry) => entry.text.includes('ผิด'));
    expect(violations).toEqual([]);
  });

  it('includes beginner-friendly primary CTA and hero headline', () => {
    expect(thMessages.landing.hero.primaryCta).toBe('เริ่มผจญภัยเลย');
    expect(thMessages.landing.hero.title).toContain('สร้างเว็บแรกของคุณใน 5 นาที');
  });
});

describe('Button design system primitives', () => {
  it('renders 3D game button with >= 44px touch target classes', () => {
    render(<Button variant="game3d">เริ่มผจญภัยเลย</Button>);
    const button = screen.getByRole('button', { name: 'เริ่มผจญภัยเลย' });
    expect(button).toHaveClass('btn-game-3d');
    expect(button).toHaveClass('min-h-[44px]');
    expect(button).toHaveClass('min-w-[44px]');
  });
});
