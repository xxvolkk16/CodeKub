import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('Lesson Engine (Phase 1)', () => {
  test('plays w0-l1 (code): retry feedback → 3-level diff hint → apply solution → pass & WCAG 2.2 AA', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/lesson/w0-l1');

    await expect(page.getByRole('heading', { level: 1 })).toContainText('แก้ป้ายร้านแรกของคุณ');
    await expect(page.getByTestId('codemirror-editor')).toBeVisible();

    // Starter code should fail check and show warm-yellow retry feedback
    await page.getByTestId('check-answer-btn').click();
    const feedback = page.getByTestId('feedback-sheet');
    await expect(feedback).toBeVisible();
    await expect(feedback).toContainText('ร้านขนมป้าแดง');

    // Dismiss feedback and unlock all 3 hint levels (Nudge → Pointer → Solution diff)
    await feedback.getByRole('button', { name: 'ปิดแถบผลลัพธ์' }).click();
    await page.getByRole('button', { name: /คำใบ้ที่ 1/ }).click();
    await page.getByRole('button', { name: /คำใบ้ที่ 2/ }).click();
    await page.getByRole('button', { name: /ดูเฉลยแบบเทียบจุดต่าง/ }).click();

    await expect(page.getByTestId('solution-diff')).toBeVisible();
    await expect(page.getByTestId('solution-diff')).toContainText('ร้านขนมป้าแดง');

    // Apply solution and check answer → should pass
    await page.getByRole('button', { name: /ลองนำโค้ดเฉลยไปใส่ในตัวแก้ไข/ }).click();
    await page.getByTestId('check-answer-btn').click();
    await expect(feedback).toBeVisible();
    await expect(feedback).toContainText('เยี่ยมมาก');
    await expect(feedback.getByTestId('feedback-open-reward')).toBeVisible();

    const axeResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const blocking = axeResults.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious',
    );
    expect(blocking, JSON.stringify(blocking, null, 2)).toEqual([]);
  });

  test('plays w0-l5 (quiz + page-inspector widget + glossary) and w1-l1 (blocks via keyboard buttons)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });

    // w0-l5: quiz + page-inspector widget (D-04) + Glossary popover (FX-12) + non-code Level 3 hint without diff (D-06)
    await page.goto('/lesson/w0-l5');
    await expect(page.getByText('ตาวิเศษส่องโค้ดเบื้องหลัง')).toBeVisible();
    await page.getByTestId('glossary-term-html').first().click();
    await expect(page.getByTestId('glossary-popover')).toBeVisible();
    await page.getByRole('button', { name: /ปิดคำอธิบายศัพท์/ }).click();

    await page.getByRole('button', { name: /สั่งขนมเลย/ }).click();
    await expect(page.locator('code', { hasText: '<button>สั่งขนมเลย</button>' })).toBeVisible();

    await page.getByRole('button', { name: /คำใบ้ที่ 1/ }).click();
    await expect(page.getByTestId('hint-modal')).toBeVisible();
    await page.getByRole('button', { name: /คำใบ้ที่ 2/ }).click();
    await page.getByRole('button', { name: /ดูคำตอบที่ถูกต้อง/ }).click();
    await expect(page.getByTestId('solution-answer')).toBeVisible();
    await expect(page.getByTestId('solution-diff')).toHaveCount(0);
    await page.getByTestId('hint-modal-close-btn').click();

    await page.getByRole('radio', { name: '<button>สั่งขนมเลย</button>' }).click();
    await page.getByTestId('check-answer-btn').click();
    await expect(page.getByTestId('feedback-sheet')).toContainText('เยี่ยมมาก');

    // w1-l1: blocks reordered with accessible Up/Down buttons (WCAG 2.2 AA)
    await page.goto('/lesson/w1-l1');
    await expect(page.getByText('อัปเดตอัตโนมัติ')).toBeVisible();

    // Regression guard: idle preview iframe on w1-l1 must not continuously remount/flicker
    const remountCount = await page.evaluate(async () => {
      const container = document.querySelector('iframe[sandbox="allow-scripts"]')?.parentElement;
      if (!container) return -1;
      let changes = 0;
      const observer = new MutationObserver(() => {
        changes += 1;
      });
      observer.observe(container, { childList: true });
      await new Promise((r) => setTimeout(r, 900));
      observer.disconnect();
      return changes;
    });
    expect(remountCount).toBe(0);

    // Initial order: close-h1 (0), text-shop (1), open-h1 (2)
    // Move open-h1 up twice to index 0, then move close-h1 down once to index 2
    await page.getByRole('button', { name: 'เลื่อนบล็อก <h1> ขึ้น' }).click();
    await page.getByRole('button', { name: 'เลื่อนบล็อก <h1> ขึ้น' }).click();
    await page.getByRole('button', { name: 'เลื่อนบล็อก </h1> ลง' }).click();

    await page.getByTestId('check-answer-btn').click();
    await expect(page.getByTestId('feedback-sheet')).toContainText('เยี่ยมมาก');
  });

  test('plays w1-l2 (fill), w1-l3 (bughunt), and w1-l4 (predict)', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });

    // w1-l2: fill
    await page.goto('/lesson/w1-l2');
    await page.getByLabel(/ช่องว่างที่ 1/).fill('p');
    await page.getByLabel(/ช่องว่างที่ 2/).fill('p');
    await page.getByTestId('check-answer-btn').click();
    await expect(page.getByTestId('feedback-sheet')).toContainText('เยี่ยมมาก');

    // w1-l3: bughunt (starter triggers Thai HTML unclosed tag hint)
    await page.goto('/lesson/w1-l3');
    await page.getByTestId('check-answer-btn').click();
    await expect(page.getByTestId('feedback-sheet')).toContainText('</h1>');

    // w1-l4: predict
    await page.goto('/lesson/w1-l4');
    await page.getByRole('radio', { name: 'เมนูขนมวันนี้' }).click();
    await page.getByTestId('check-answer-btn').click();
    await expect(page.getByTestId('feedback-sheet')).toContainText('เยี่ยมมาก');
  });

  test('renders mobile 375px lesson player with tabs, symbol bar, no overflow, and passes WCAG 2.2 AA', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/lesson/w0-l1');

    // Mobile tab switching
    await expect(page.getByRole('tab', { name: 'โค้ด' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('button', { name: 'แทรกสัญลักษณ์ <' })).toBeVisible();

    await page.getByRole('tab', { name: 'ภารกิจ' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    await page.getByRole('tab', { name: 'ผลลัพธ์' }).click();
    await expect(page.locator('iframe[sandbox="allow-scripts"]')).toBeVisible();

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasOverflow).toBe(false);

    const axeResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const blocking = axeResults.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious',
    );
    expect(blocking, JSON.stringify(blocking, null, 2)).toEqual([]);
  });

  test('fits key controls (mission, editor/widget, hint, check button) above the fold on 1280x720 laptop without scrolling', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });

    for (const lessonPath of [
      '/lesson/w0-l1',
      '/lesson/w0-l5',
      '/lesson/w1-l13',
      '/lesson/w2-l2',
      '/lesson/w3-l2',
    ]) {
      await page.goto(lessonPath);
      const checkBtn = page.getByTestId('check-answer-btn');
      const hintBtn = page.getByTestId('hint-drawer-trigger');
      await expect(checkBtn).toBeVisible();
      await expect(hintBtn).toBeVisible();

      const checkBox = await checkBtn.boundingBox();
      const hintBox = await hintBtn.boundingBox();
      expect(checkBox, `${lessonPath}: check button boundingBox`).not.toBeNull();
      expect(hintBox, `${lessonPath}: hint button boundingBox`).not.toBeNull();
      expect(checkBox!.y + checkBox!.height).toBeLessThanOrEqual(720);
      expect(hintBox!.y + hintBox!.height).toBeLessThanOrEqual(720);
    }

    // Verify w2-l2 fill blank guide chips & non-clipped short placeholders
    await page.goto('/lesson/w2-l2');
    await expect(page.getByText('คุณสมบัติเปลี่ยนสีตัวอักษร')).toBeVisible();
    await expect(page.getByPlaceholder('ช่องที่ 1')).toBeVisible();
    await expect(page.getByPlaceholder('ช่องที่ 2')).toBeVisible();

    // Regression guard: pressing Enter repeatedly in CodeMirror must scroll internally without expanding layout
    await page.goto('/lesson/w0-l1');
    const cmBoxBefore = await page.getByTestId('codemirror-editor').boundingBox();
    const cmContent = page.locator('[data-testid="codemirror-editor"] .cm-content');
    await cmContent.click();
    for (let i = 0; i < 25; i += 1) {
      await page.keyboard.press('Enter');
    }
    const cmBoxAfter = await page.getByTestId('codemirror-editor').boundingBox();
    expect(cmBoxBefore).not.toBeNull();
    expect(cmBoxAfter).not.toBeNull();
    expect(Math.round(cmBoxAfter!.height)).toBe(Math.round(cmBoxBefore!.height));
    expect(cmBoxAfter!.height).toBeLessThanOrEqual(270);

    // Zero-scroll tabbed output panel: Console auto-active on w3-l1 & CodeStepper auto-active on w3-l2
    await page.goto('/lesson/w3-l1');
    const w3l1Console = page.getByTestId('console-pane');
    await expect(w3l1Console).toBeVisible();
    const w3l1ConsoleBox = await w3l1Console.boundingBox();
    expect(w3l1ConsoleBox).not.toBeNull();
    expect(w3l1ConsoleBox!.y + w3l1ConsoleBox!.height).toBeLessThanOrEqual(720);

    await page.goto('/lesson/w3-l2');
    const w3l2Stepper = page.getByTestId('code-stepper-widget');
    await expect(w3l2Stepper).toBeVisible();
    const w3l2StepperBox = await w3l2Stepper.boundingBox();
    expect(w3l2StepperBox).not.toBeNull();
    expect(w3l2StepperBox!.y + w3l2StepperBox!.height).toBeLessThanOrEqual(720);

    await page.getByTestId('output-tab-console').click();
    const w3l2Console = page.getByTestId('console-pane');
    await expect(w3l2Console).toBeVisible();
    const w3l2ConsoleBox = await w3l2Console.boundingBox();
    expect(w3l2ConsoleBox).not.toBeNull();
    expect(w3l2ConsoleBox!.y + w3l2ConsoleBox!.height).toBeLessThanOrEqual(720);

    const w3l2Axe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
      .analyze();
    expect(w3l2Axe.violations).toEqual([]);
  });

  test('plays World 2 Boss (CSS), World 3 CodeStepper (FX-06) + Boss (Cash Register), and YAML Previewer (FX-35)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });

    // World 2 Boss (w2-l15 CSS Shop Makeover)
    await page.goto('/lesson/w2-l15');
    const w2Boss = page.getByTestId('boss-battle-header');
    await expect(w2Boss).toContainText('5/5 HP');
    await page.getByRole('button', { name: /คำใบ้ที่ 1/ }).click();
    await page.getByRole('button', { name: /คำใบ้ที่ 2/ }).click();
    await page.getByRole('button', { name: /ดูเฉลยแบบเทียบจุดต่าง/ }).click();
    await page.getByRole('button', { name: /ลองนำโค้ดเฉลยไปใส่ในตัวแก้ไข/ }).click();
    await page.getByTestId('check-answer-btn').click();
    await expect(w2Boss).toContainText('0/5 HP');
    await expect(page.getByTestId('feedback-sheet')).toContainText('เยี่ยมมาก');

    // World 3 CodeStepper widget (FX-06) on w3-l2
    await page.goto('/lesson/w3-l2');
    const stepper = page.getByTestId('code-stepper-widget');
    await expect(stepper).toBeVisible();
    await expect(stepper).toContainText('ขั้นที่ 1 / 4');
    await stepper.getByTestId('code-stepper-next').click();
    await expect(stepper).toContainText('ขั้นที่ 2 / 4');
    await expect(stepper).toContainText('20');

    // World 3 Boss (w3-l19 Cash Register) — interactive DOM clicks tested in real iframe sandbox
    await page.goto('/lesson/w3-l19');
    const w3Boss = page.getByTestId('boss-battle-header');
    await expect(w3Boss).toContainText('4/4 HP');
    await page.getByRole('button', { name: /คำใบ้ที่ 1/ }).click();
    await page.getByRole('button', { name: /คำใบ้ที่ 2/ }).click();
    await page.getByRole('button', { name: /ดูเฉลยแบบเทียบจุดต่าง/ }).click();
    await page.getByRole('button', { name: /ลองนำโค้ดเฉลยไปใส่ในตัวแก้ไข/ }).click();
    await page.getByTestId('check-answer-btn').click();
    await expect(w3Boss).toContainText('0/4 HP');
    await expect(page.getByTestId('feedback-sheet')).toContainText('เยี่ยมมาก');

    // FX-35 YAML Lesson Previewer (dev/test mode)
    await page.goto('/dev/lesson-preview');
    await page.getByTestId('yaml-preview-run-btn').click();
    await expect(page.getByText('ผ่าน Zod Schema พร้อมทดลองเล่น')).toBeVisible();
  });
});
