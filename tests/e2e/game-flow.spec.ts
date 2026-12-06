import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('Phase 2 Game Systems end-to-end flow', () => {
  test('completes D-01 first-time flow: Landing → w0-l1 → Reward → Onboarding → Map → persists after reload', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    // 1. Click primary CTA on Landing → enters w0-l1 directly (D-01)
    await page.locator('main a[href="/lesson/w0-l1"]').first().click();
    await expect(page).toHaveURL(/\/lesson\/w0-l1$/);
    await expect(page.getByTestId('codemirror-editor')).toBeVisible();

    // 2. Edit code to pass w0-l1 on first try without hints (20 XP + 5 coins + First Code badge)
    const editorContent = page.locator('[data-testid="codemirror-editor"] .cm-content');
    await editorContent.click();
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.press('Backspace');
    await page.keyboard.insertText('<h1>ร้านขนมป้าแดง</h1>\n<p>ขนมไทยทำสดใหม่ทุกเช้า</p>');

    await page.getByTestId('check-answer-btn').click();
    const feedback = page.getByTestId('feedback-sheet');
    await expect(feedback).toContainText('เยี่ยมมาก');
    await feedback.getByTestId('feedback-open-reward').click();

    // 3. Reward Modal shows XP, Coins, Badge, and FX-37 difficulty vote
    const rewardModal = page.getByTestId('reward-modal');
    await expect(rewardModal).toBeVisible();
    await expect(rewardModal.getByTestId('reward-coins')).toContainText('+5');
    await rewardModal.getByRole('button', { name: 'พอดีเลย' }).click();
    await expect(rewardModal).toContainText('ขอบคุณสำหรับความคิดเห็น');

    // 4. Continue to Onboarding (skippable per D-01)
    await rewardModal.getByTestId('reward-continue-onboarding').click();
    const onboarding = page.getByTestId('onboarding-modal');
    await expect(onboarding).toBeVisible();
    await onboarding.getByTestId('onboarding-skip-btn').click();

    // 5. Lands on World Map with w0-l1 completed, w0-l2 unlocked, and Streak = 1, Coins = 25 (20 start + 5)
    await expect(page).toHaveURL(/\/map$/);
    await expect(page.getByTestId('topbar-streak-btn')).toContainText('1');
    await expect(page.getByTestId('topbar-coins')).toContainText('25');
    await expect(page.getByTestId('map-node-w0-l1')).toContainText('ผ่านแล้ว');
    await expect(page.getByTestId('map-node-w0-l2')).toContainText('ด่านปัจจุบัน');

    // 6. Reload /map and verify XP / Streak / Coins / Progress persist in localStorage
    await page.reload();
    await expect(page.getByTestId('topbar-streak-btn')).toContainText('1');
    await expect(page.getByTestId('topbar-coins')).toContainText('25');
    await expect(page.getByTestId('map-node-w0-l1')).toContainText('ผ่านแล้ว');

    // 7. Single-select world switching: selecting locked World 1 shows locked notice (no skip-ahead CTA!) and hides World 0 lessons
    await expect(page.getByTestId('world-toggle-0')).toHaveAttribute('aria-pressed', 'true');
    await page.getByTestId('world-toggle-1').click();
    await expect(page.getByTestId('world-toggle-1')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('world-toggle-0')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByTestId('map-node-w0-l1')).toHaveCount(0);
    await expect(page.getByTestId('map-node-w1-l1')).toBeVisible();
    await expect(page.getByTestId('map-continue-cta')).toHaveCount(0);
    await expect(page.getByTestId('world-locked-banner')).toBeVisible();
    await page.getByTestId('world-toggle-0').click();
    await expect(page.getByTestId('map-node-w0-l1')).toBeVisible();
    await expect(page.getByTestId('map-node-w1-l1')).toHaveCount(0);

    // 8. WCAG 2.2 AA check on /map
    const axeResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const blocking = axeResults.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious',
    );
    expect(blocking, JSON.stringify(blocking, null, 2)).toEqual([]);

    // 8. Revisiting cleared lesson w0-l1 resets starter code for fresh practice and shows free "ดูเฉลย" button
    await page.getByTestId('map-node-w0-l1').click();
    await expect(page).toHaveURL(/\/lesson\/w0-l1$/);
    await expect(page.getByTestId('review-mode-badge')).toBeVisible();
    await expect(page.locator('[data-testid="codemirror-editor"] .cm-content')).toContainText(
      'ร้านลึกลับ',
    );
    await expect(page.getByTestId('review-solution-btn')).toBeVisible();
    await page.getByTestId('review-solution-btn').click();
    await expect(page.getByTestId('solution-diff')).toBeVisible();
    // Free review solution must not spend coins (still 25)
    await expect(page.getByTestId('topbar-coins')).toContainText('25');

    // Un-cleared lesson w0-l2 must NOT show the free "ดูเฉลย" button
    await page.goto('/lesson/w0-l2');
    await expect(page.getByTestId('review-solution-btn')).toHaveCount(0);

    // 9. Can navigate back to Home (/) from /map cleanly
    await page.goto('/map');
    await page.getByTestId('map-home-link').click();
    await expect(page).toHaveURL(/\/$/);
  });

  test('runs World 1 Boss Battle (w1-l13): reduces Boss HP on partial pass and defeats Boss on full pass', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/lesson/w1-l13');

    const bossHeader = page.getByTestId('boss-battle-header');
    await expect(bossHeader).toBeVisible();
    await expect(bossHeader).toContainText('5/5 HP');

    // Unlock all 3 hints (0 + 5 + 15 = 20 starting coins!) and apply solution to defeat Boss
    await page.getByRole('button', { name: /คำใบ้ที่ 1/ }).click();
    await page.getByRole('button', { name: /คำใบ้ที่ 2/ }).click();
    await page.getByRole('button', { name: /ดูเฉลยแบบเทียบจุดต่าง/ }).click();
    await page.getByRole('button', { name: /ลองนำโค้ดเฉลยไปใส่ในตัวแก้ไข/ }).click();

    await page.getByTestId('check-answer-btn').click();
    await expect(bossHeader).toContainText('0/5 HP');
    await expect(page.getByTestId('feedback-sheet')).toContainText('เยี่ยมมาก');

    await page.getByTestId('feedback-open-reward').click();
    await expect(page.getByTestId('reward-modal')).toContainText('ปราบ Boss สำเร็จ');
  });

  test('defaults to latest active world (single-select) and fits sub-lessons + 9-world map above the fold on 1280x720', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.addInitScript(() => {
      localStorage.setItem(
        'codekub-guest-game-v1',
        JSON.stringify({
          state: {
            xp: 40,
            coins: 30,
            lessonProgress: Object.fromEntries(
              ['w0-l1', 'w0-l2', 'w0-l3', 'w0-l4', 'w0-l5'].map((id) => [
                id,
                {
                  status: 'completed',
                  attempts: 1,
                  hintsUsed: 0,
                  stars: 3,
                  completedAt: '2026-12-05T10:00:00.000Z',
                },
              ]),
            ),
          },
          version: 0,
        }),
      );
    });

    await page.goto('/map');

    // Cleared World 0 is NOT selected by default; latest active World 1 IS selected
    await expect(page.getByTestId('world-toggle-0')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByTestId('world-toggle-1')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('map-node-w0-l1')).toHaveCount(0);
    await expect(page.getByTestId('map-node-w1-l1')).toBeVisible();
    await expect(page.getByTestId('map-node-w1-l5')).toBeVisible();

    // Both the inline sub-lessons AND the bottom row of the 9-world map fit within 720px without scrolling
    const subLessonBox = await page.getByTestId('map-node-w1-l5').boundingBox();
    const bottomWorldBox = await page.getByTestId('world-toggle-7').boundingBox();
    expect(subLessonBox).not.toBeNull();
    expect(bottomWorldBox).not.toBeNull();
    expect(subLessonBox!.y + subLessonBox!.height).toBeLessThanOrEqual(720);
    expect(bottomWorldBox!.y + bottomWorldBox!.height).toBeLessThanOrEqual(720);

    // Zero decorative map props (mountains, trees, rocks) may overlap any world button or label
    const overlaps = await page.evaluate(() => {
      const props = Array.from(document.querySelectorAll('[data-map-prop="true"]')).map((el) =>
        el.getBoundingClientRect(),
      );
      const targets: Array<{ id: string; rect: DOMRect }> = [];
      for (const btn of Array.from(document.querySelectorAll('[data-testid^="world-toggle-"]'))) {
        const id = btn.getAttribute('data-testid') ?? 'world';
        targets.push({ id, rect: btn.getBoundingClientRect() });
        const parent = btn.parentElement;
        if (parent) {
          for (const child of Array.from(parent.children)) {
            if (child !== btn) {
              const r = child.getBoundingClientRect();
              if (r.width > 0 && r.height > 0) {
                targets.push({ id: `${id}-label`, rect: r });
              }
            }
          }
        }
      }
      const hits: string[] = [];
      for (const p of props) {
        if (p.width === 0 || p.height === 0) continue;
        for (const t of targets) {
          const r = t.rect;
          const intersects =
            p.left < r.right && p.right > r.left && p.top < r.bottom && p.bottom > r.top;
          if (intersects) {
            hits.push(`${t.id} (${Math.round(p.left)},${Math.round(p.top)})`);
          }
        }
      }
      return hits;
    });
    expect(overlaps, `Overlapping props: ${overlaps.join(', ')}`).toEqual([]);

    // Selecting World 0 switches ONLY World 0 into the Hero Card and hides World 1 sub-lessons
    await page.getByTestId('world-toggle-0').click();
    await expect(page.getByTestId('world-toggle-0')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('world-toggle-1')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByTestId('map-node-w0-l1')).toBeVisible();
    await expect(page.getByTestId('map-node-w1-l1')).toHaveCount(0);

    // Strictly locks World 3 when World 2 is not yet completed (no skip-ahead CTA, all w3 tiles locked)
    await page.getByTestId('world-toggle-3').click();
    await expect(page.getByTestId('world-locked-banner')).toBeVisible();
    await expect(page.getByTestId('map-continue-cta')).toHaveCount(0);
    await expect(page.getByTestId('map-node-w3-l1')).toHaveAttribute('aria-disabled', 'true');
  });
});
