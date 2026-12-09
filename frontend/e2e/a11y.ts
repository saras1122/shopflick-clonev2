import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/**
 * Runs axe on the settled page and expects no serious or critical violations.
 *
 * Sections fade in as they scroll into view, and axe skips content that is still invisible and
 * misreads colours that are half-way through a fade. So the page is first scrolled from top to
 * bottom (revealing every section), then every running transition is awaited: axe then checks all
 * of the content, in the colours people actually see.
 */
export async function expectNoSeriousA11yIssues(page: Page, label?: string) {
  await page.evaluate(async () => {
    const step = Math.max(200, Math.floor(window.innerHeight / 2));
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }
    window.scrollTo(0, 0);
  });
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((animation) => Number.isFinite(Number(animation.effect?.getComputedTiming().endTime)))
        .map((animation) => animation.finished.catch(() => undefined)),
    ),
  );
  const results = await new AxeBuilder({ page }).analyze();
  expect(
    results.violations.filter((v) => v.impact === "serious" || v.impact === "critical"),
    label,
  ).toEqual([]);
}
