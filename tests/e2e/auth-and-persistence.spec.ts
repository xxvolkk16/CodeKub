import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('Phase 3: Auth, Guest Merge, Persistence & Settings', () => {
  test('Guest completes w0-l1 -> Dev Quick Login -> merges & persists across localStorage wipe -> idempotent complete -> Settings', async ({
    page,
  }) => {
    const uniqueEmail = `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@codekub.dev`;

    // 1. Start as Guest on w0-l1 and complete it
    await page.goto('/lesson/w0-l1');
    await page.evaluate(() => localStorage.clear());
    await page.reload();

    const editor = page.locator('[data-testid="codemirror-editor"] .cm-content');
    await expect(editor).toBeVisible();
    await editor.click();
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.press('Backspace');
    await page.keyboard.insertText('<h1>ร้านขนมป้าแดง</h1>\n<p>ขนมไทยทำสดใหม่ทุกเช้า</p>');

    await page.getByTestId('check-answer-btn').click();
    const feedback = page.getByTestId('feedback-sheet');
    await expect(feedback).toContainText('เยี่ยมมาก', { timeout: 10_000 });
    await feedback.getByTestId('feedback-open-reward').click();

    await expect(page.getByTestId('reward-modal')).toBeVisible();
    await page.getByTestId('reward-continue-onboarding').click();
    await expect(page.getByTestId('onboarding-modal')).toBeVisible();
    await page.getByTestId('onboarding-skip-btn').click();

    await expect(page).toHaveURL(/\/map$/);
    await expect(page.getByTestId('map-node-w0-l1')).toContainText('ผ่านแล้ว');

    // 2. Navigate to /login from TopBar and check WCAG 2.2 AA
    await page.getByTestId('topbar-login-link').click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByTestId('guest-merge-notice')).toBeVisible();

    const loginAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
      .analyze();
    expect(
      loginAxe.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious'),
    ).toEqual([]);

    // 3. Sign in with Dev Quick Login -> auto-merges Guest w0-l1 into account -> redirects to /map
    await page.getByTestId('dev-login-email-input').fill(uniqueEmail);
    await page.getByTestId('dev-login-name-input').fill('ช่างเว็บทดสอบ');
    await page.getByTestId('dev-login-submit-btn').click();

    await expect(page).toHaveURL(/\/map$/, { timeout: 15_000 });
    await expect(page.getByTestId('topbar-account-link')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByTestId('map-node-w0-l1')).toContainText('ผ่านแล้ว');

    // 4. Wipe localStorage completely & reload -> progress MUST persist from server database!
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await expect(page.getByTestId('topbar-account-link')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByTestId('map-node-w0-l1')).toContainText('ผ่านแล้ว', {
      timeout: 10_000,
    });

    // 5. Idempotency check: calling POST /api/progress/w0-l1/complete again MUST award 0 XP
    const duplicateRes = await page.request.post('/api/progress/w0-l1/complete', {
      data: { attempts: 1, hintsUsed: 0 },
    });
    expect(duplicateRes.ok()).toBe(true);
    const duplicateJson = (await duplicateRes.json()) as {
      alreadyClaimed: boolean;
      reward: { xp: number; coins: number };
    };
    expect(duplicateJson.alreadyClaimed).toBe(true);
    expect(duplicateJson.reward.xp).toBe(0);
    expect(duplicateJson.reward.coins).toBe(0);

    // 6. Visit /settings, verify all key sections fit above the fold on 1280x720 without scrolling, check WCAG 2.2 AA, save & reload
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.getByTestId('topbar-account-link').click();
    await expect(page).toHaveURL(/\/settings$/);
    await expect(page.getByTestId('settings-email-value')).toContainText(uniqueEmail);

    const viewportFit = await page.evaluate(() => {
      const ids = [
        'settings-goal-section',
        'settings-privacy-section',
        'settings-signout-btn',
        'settings-save-btn',
      ];
      return ids.map((id) => {
        const el = document.querySelector(`[data-testid="${id}"]`);
        const rect = el?.getBoundingClientRect();
        return { id, bottom: rect?.bottom ?? 9999, vh: window.innerHeight };
      });
    });
    for (const item of viewportFit) {
      expect(item.bottom, `${item.id} should fit within 720px viewport`).toBeLessThanOrEqual(
        item.vh,
      );
    }

    const settingsAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
      .analyze();
    expect(
      settingsAxe.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious'),
    ).toEqual([]);

    await page.getByTestId('settings-display-name-input').fill('ป้าแดงสายโค้ด');
    await page.getByTestId('settings-notif-enabled').check();
    await page.getByTestId('settings-leaderboard-optout').check();
    await page.getByTestId('settings-save-btn').click();
    await expect(page.getByTestId('settings-save-status')).toBeVisible({ timeout: 10_000 });

    await page.reload();
    await expect(page.getByTestId('settings-display-name-input')).toHaveValue('ป้าแดงสายโค้ด', {
      timeout: 10_000,
    });
    await expect(page.getByTestId('settings-notif-enabled')).toBeChecked();
    await expect(page.getByTestId('settings-leaderboard-optout')).toBeChecked();

    // 7. Sign out opens confirmation popup -> cancel keeps session -> confirm signs out to /map
    await page.getByTestId('settings-signout-btn').click();
    await expect(page.getByTestId('signout-confirm-modal')).toBeVisible();
    await page.getByTestId('signout-cancel-btn').click();
    await expect(page.getByTestId('signout-confirm-modal')).toBeHidden();
    await expect(page).toHaveURL(/\/settings$/);

    await page.getByTestId('settings-signout-btn').click();
    await expect(page.getByTestId('signout-confirm-modal')).toBeVisible();
    await page.getByTestId('signout-confirm-btn').click();
    await expect(page).toHaveURL(/\/map$/, { timeout: 10_000 });
    await expect(page.getByTestId('topbar-login-link')).toBeVisible({ timeout: 10_000 });
  });
});
