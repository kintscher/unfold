import { expect, test, type Page } from '@playwright/test';
import { SUGGESTIONS } from '../lib/prompts';

/** Collects uncaught errors; the test fails if any appear. */
function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('unfold-model', 'demo'));
});

test('empty state shows suggestions', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('button', { name: new RegExp(SUGGESTIONS[0]!.label) }).first()).toBeVisible();
  expect(errors).toEqual([]);
});

for (const s of SUGGESTIONS) {
  test(`demo: ${s.label}`, async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto('/');
    // Type the prompt rather than clicking its card: the empty state may show only some suggestions.
    await page.getByRole('textbox', { name: 'Message' }).fill(s.prompt);
    await page.getByRole('textbox', { name: 'Message' }).press('Enter');

    // The reply streams (Stop is shown), then settles (Send is back).
    // Exact names: by default a name matches as a substring, so a streamed step like
    // "…then send it right…" would pass for the composer's Send button mid-stream.
    await expect(page.getByRole('button', { name: 'Stop', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Send', exact: true })).toBeVisible({ timeout: 30_000 });

    // Every component that was drawn has finished building.
    const figures = page.locator('figure[role="figure"]');
    for (const fig of await figures.all()) await expect(fig).toHaveAttribute('aria-busy', 'false');

    expect(errors, errors.join('\n')).toEqual([]);
  });
}
