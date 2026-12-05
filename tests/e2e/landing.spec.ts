import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const VIEWPORTS = [
  { name: 'mobile-375', width: 375, height: 812 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'desktop-1280', width: 1280, height: 800 },
] as const;

test.describe('Landing page (Phase 0)', () => {
  for (const vp of VIEWPORTS) {
    test(`renders cleanly with no horizontal overflow and passes WCAG 2.2 AA on ${vp.name}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/');

      await expect(page.locator('html')).toHaveAttribute('lang', 'th');

      const heading = page.getByRole('heading', { level: 1 });
      await expect(heading).toContainText('สร้างเว็บแรกของคุณใน 5 นาที');

      const primaryCta = page.locator('main a[href="/lesson/w0-l1"]').first();
      await expect(primaryCta).toBeVisible();
      const ctaBox = await primaryCta.boundingBox();
      expect(ctaBox).not.toBeNull();
      expect(ctaBox!.height).toBeGreaterThanOrEqual(44);
      expect(ctaBox!.width).toBeGreaterThanOrEqual(44);

      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(hasOverflow).toBe(false);

      const axeResults = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze();

      const blockingViolations = axeResults.violations.filter(
        (v) => v.impact === 'critical' || v.impact === 'serious',
      );
      expect(blockingViolations, JSON.stringify(blockingViolations, null, 2)).toEqual([]);
    });
  }

  test('navigates directly from primary CTA to lesson w0-l1 (D-01) and passes WCAG 2.2 AA', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    await page.locator('main a[href="/lesson/w0-l1"]').first().click();
    await expect(page).toHaveURL(/\/lesson\/w0-l1$/);
    await expect(page).toHaveTitle(/CodeQuest/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('แก้ป้ายร้านแรกของคุณ');

    const axeResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const blockingViolations = axeResults.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious',
    );
    expect(blockingViolations, JSON.stringify(blockingViolations, null, 2)).toEqual([]);
  });

  test('supports keyboard focus on skip link and FAQ disclosure', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    await page.keyboard.press('Tab');
    const skipLink = page.getByRole('link', { name: 'ข้ามไปยังเนื้อหาหลัก' });
    await expect(skipLink).toBeFocused();

    const firstSummary = page.locator('#faq summary').first();
    await firstSummary.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#faq details').first()).toHaveAttribute('open', '');
  });

  test('scrolls back to the top when the user reloads the page', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    await page.locator('footer').scrollIntoViewIfNeeded();
    await expect.poll(async () => page.evaluate(() => window.scrollY)).toBeGreaterThan(200);

    await page.reload();
    await expect.poll(async () => page.evaluate(() => window.scrollY)).toBe(0);
  });
});
