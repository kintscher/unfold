/** Small helpers to drive the playground like a person would, shared by record.mjs and reel.mjs. */

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Waits for the reply to start and finish, then lets the last animations land. */
export async function waitForAnswer(page, settleMs = 2200) {
  await page.getByRole('button', { name: 'Stop' }).waitFor({ timeout: 15_000 }).catch(() => {});
  await page.getByRole('button', { name: 'Send' }).waitFor({ timeout: 90_000 });
  await sleep(settleMs);
}

/** Waits until the nth component (0-based) has settled. */
export async function waitForSettled(page, n, timeout = 90_000) {
  await page.waitForFunction(
    (n) => document.querySelectorAll('figure[role="figure"]')[n]?.getAttribute('aria-busy') === 'false',
    n,
    { timeout },
  );
}

export const figureCount = (page) => page.locator('figure[role="figure"]').count();

/** Glides a slider's thumb to a fraction of its track with an ease-in-out hand movement. */
export async function drag(page, name, to, ms = 1200) {
  const slider = page.getByRole('slider', { name }).last();
  await slider.scrollIntoViewIfNeeded();
  const box = await slider.boundingBox();
  const [min, max, value] = await slider.evaluate((el) => [Number(el.min || 0), Number(el.max || 100), Number(el.value || 0)]);
  const y = box.y + box.height / 2;
  // A native range's thumb centre never reaches the element's edge: inset by about a thumb radius.
  const inset = Math.min(10, box.width / 10);
  const at = (f) => box.x + inset + f * (box.width - 2 * inset);
  const from = at((value - min) / (max - min));
  const target = at(to);
  await page.mouse.move(from, y);
  await page.mouse.down();
  const n = Math.max(12, Math.round(ms / 28));
  for (let k = 1; k <= n; k++) {
    const p = k / n;
    const eased = p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2;
    await page.mouse.move(from + (target - from) * eased, y);
    await sleep(ms / n);
  }
  await page.mouse.up();
}

/** Clicks the last button matching `name` (the newest answer's control). */
export async function press(page, name) {
  await page.getByRole('button', { name }).last().click();
}
