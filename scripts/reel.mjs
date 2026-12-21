#!/usr/bin/env node
/**
 * Records a captioned 4:5 launch video (1080×1350 H.264) of the playground in Demo mode.
 *
 *   pnpm dev                       # in another terminal
 *   pnpm reel                      # → docs/media/reel.mp4
 *   pnpm reel --stills             # also writes a still every 2 s, to review it
 *
 * Every scene is the real app answering a real prompt; only the waiting between scenes is cut.
 * Captions sit in a band above the app window, so they never cover the UI. Needs Google Chrome.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { drag } from './lib/drive.mjs';
import { encodeReel } from './lib/mp4.mjs';

const BASE = process.env.UNFOLD_URL ?? 'http://localhost:3210';
const OUT = process.env.UNFOLD_OUT
  ? new URL(`${process.env.UNFOLD_OUT.replace(/\/?$/, '/')}`, `file://${process.cwd()}/`)
  : new URL('../docs/media/', import.meta.url);
const STILLS = process.argv.includes('--stills');
const THEME = process.argv.includes('--light') ? 'light' : 'dark';

// Geometry, in output pixels.
const W = 1080;
const H = 1350;
const BAND = 230; // caption band above the window
const MARGIN = 40;
const DPR = 1.25;
const APP = { x: MARGIN, y: BAND, w: W - 2 * MARGIN, h: H - BAND - MARGIN, radius: 28 };
const VIEWPORT = { width: APP.w / DPR, height: APP.h / DPR }; // 800 × 864 CSS px

const END_CARD = {
  ms: 3400,
  wordmark: 'Unfold',
  tagline: 'Answers you can see.',
  facts: ['Open source', 'Any LLM', '14 components'],
  url: 'unfold.kintscher.ai',
};

/**
 * start: 'type' shows the prompt being typed, 'send' cuts in just before Enter,
 * 'frame' cuts in once the component starts to unfold.
 * steps run after the answer has finished.
 */
const SCENES = [
  { caption: 'Nobody drew this chart.', prompt: 'How has the global EV market share grown since 2015?', start: 'frame', speed: 1.3, settle: 400, hold: 1100 },
  { caption: 'Maps that fly the route.', prompt: 'Draw the first voyage around the world', start: 'frame', speed: 1.8, settle: 1000, hold: 0 },
  {
    caption: 'Sliders you can play with.',
    prompt: 'I’m 28 and can save €400 a month. What will I have at 65?',
    start: 'frame',
    speed: 1.8,
    settle: 200,
    // Streaming plays fast; the hand on the slider plays near real time.
    steps: [{ speed: 1.15 }, { drag: { slider: 'Yearly return', to: 0.92, ms: 1500 } }],
    hold: 600,
  },
  {
    caption: 'Answers you can walk.',
    prompt: 'My monstera’s leaves are turning yellow. Why?',
    start: 'frame',
    speed: 2.4,
    settle: 200,
    steps: [{ speed: 1.2 }, { sleep: 300 }, { click: /Root rot/ }],
    hold: 1200,
  },
  {
    caption: 'Your pick goes back to the AI.',
    prompt: 'Plan me a weekend in Zürich',
    start: 'frame',
    speed: 1.9,
    settle: 200,
    steps: [{ waitAnswer: true }, { speed: 1.2 }, { sleep: 250 }, { click: /Sunset viewpoints/ }, { speed: 1.9 }, { settleNew: true }, { speed: 1.2 }],
    hold: 1100,
  },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const browser = await chromium.launch({ channel: 'chrome', args: [`--force-device-scale-factor=${DPR}`] });
  try {
    const { frames, scenes, end, colors } = await capture(browser);
    const layers = await renderLayers(browser, scenes, end, colors);
    const durationMs = end + END_CARD.ms;
    const starts = [...scenes.map((s) => s.t0), end];
    console.log(scenes.map((s, i) => `${s.caption} ${((starts[i + 1] - starts[i]) / 1000).toFixed(1)} s`).join('\n'));
    const { bytes } = await encodeReel(browser, frames, {
      origin: BASE,
      width: W,
      height: H,
      durationMs,
      background: colors.background,
      border: colors.border,
      app: APP,
      layers,
      cuts: scenes.slice(1).map((s) => s.t0),
      fps: 30,
      bitrate: 12e6,
    });
    await mkdir(OUT, { recursive: true });
    const name = THEME === 'light' ? 'reel-light' : 'reel';
    await writeFile(new URL(`${name}.mp4`, OUT), bytes);
    console.log(`${name}.mp4  ${W}×${H}  ${(durationMs / 1000).toFixed(1)} s  ${(bytes.length / 1e6).toFixed(1)} MB  ${frames.length} frames`);
    if (STILLS) await stills(browser, bytes, durationMs, name);
  } finally {
    await browser.close();
  }
}

/** Runs the scenes in one tab; frames are kept only while "live", on a timeline with the pauses removed. */
async function capture(browser) {
  const context = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: DPR, colorScheme: THEME });
  await context.addInitScript((theme) => {
    localStorage.setItem('unfold-model', 'demo');
    localStorage.setItem('unfold-theme', theme);
  }, THEME);
  const page = await context.newPage();
  page.on('pageerror', (e) => console.warn('page error:', e.message));
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.getByText('Answers you can see.').waitFor();
  await sleep(1400);

  const colors = await page.evaluate(() => {
    const s = getComputedStyle(document.documentElement);
    return { background: s.getPropertyValue('--background').trim(), border: s.getPropertyValue('--border').trim() };
  });

  const cdp = await context.newCDPSession(page);
  const frames = [];
  // The reel clock runs only while live, at the current scene's speed.
  let live = false;
  let seg = { wall: 0, reel: 0, speed: 1 };
  let reelEnd = 0;
  const now = () => Date.now();
  const reelTime = (wall) => seg.reel + (wall - seg.wall) / seg.speed;
  cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    const wall = metadata.timestamp * 1000;
    if (live && wall >= seg.wall) frames.push({ data, t: reelTime(wall) });
    cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: APP.w, maxHeight: APP.h });

  /** Starts (or resumes) the reel where it paused, and grabs the current screen as the cut's first frame. */
  async function resume(speed = 1) {
    seg = { wall: now(), reel: reelEnd, speed };
    live = true;
    const shot = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 92 });
    const cut = { data: shot.data, t: seg.reel };
    frames.push(cut);
    return cut;
  }
  /** Changes the playback speed from now on, without a cut. */
  function setSpeed(speed) {
    const wall = now();
    seg = { wall, reel: reelTime(wall), speed };
  }
  function pause() {
    reelEnd = reelTime(now());
    live = false;
  }

  const input = page.locator('#composer-input');
  const figures = page.locator('figure[role="figure"]');
  const scenes = [];
  for (const [i, scene] of SCENES.entries()) {
    if (i > 0) {
      pause();
      await waitForAnswer(page); // let the previous answer finish off camera
      await newChat(page);
    }
    const speed = scene.speed ?? 1.15;
    let cut;
    if (scene.start === 'type') cut = await resume(speed);
    await input.click();
    await input.pressSequentially(scene.prompt, { delay: scene.start === 'type' ? 22 : 0 });
    await sleep(scene.start === 'type' ? 250 : 120);
    if (scene.start === 'send') cut = await resume(speed);
    const before = await figures.count();
    await input.press('Enter');
    await page.waitForFunction((n) => document.querySelectorAll('figure[role="figure"]').length > n, before, { timeout: 20_000 });
    if (scene.start === 'frame') cut = await resume(speed);
    // The scene ends once the component has settled, not when the follow-up text is done.
    await page.waitForFunction(
      (n) => {
        const f = document.querySelectorAll('figure[role="figure"]')[n];
        return f && f.getAttribute('aria-busy') === 'false';
      },
      before,
      { timeout: 90_000 },
    );
    await sleep(scene.settle ?? 700);
    for (const step of scene.steps ?? []) {
      if (step.speed) setSpeed(step.speed);
      else await runStep(page, step);
    }
    await sleep(scene.hold ?? 900);
    scenes.push({ ...scene, cut });
  }
  pause();
  await cdp.send('Page.stopScreencast');
  await context.close();
  // Squeeze any stretch where nothing painted down to MAX_IDLE. Cuts move with their first frame.
  const MAX_IDLE = 900;
  frames.sort((a, b) => a.t - b.t);
  const lastRaw = frames[frames.length - 1].t;
  let shift = 0;
  for (let k = 1; k < frames.length; k++) {
    const gap = frames[k].t + shift - frames[k - 1].t;
    if (gap > MAX_IDLE) shift -= gap - MAX_IDLE;
    frames[k].t += shift;
  }
  for (const s of scenes) s.t0 = s.cut.t;
  const end = frames[frames.length - 1].t + Math.min(MAX_IDLE, reelEnd - lastRaw);
  return { frames, scenes, end, colors };
}

async function newChat(page) {
  // The wordmark in the top bar starts a new conversation.
  await page.getByRole('button', { name: 'Unfold', exact: true }).first().click();
  await page.getByText('Answers you can see.').waitFor();
  // Park the pointer on the empty top bar, so no hover state shows while the next answer streams.
  await page.mouse.move(VIEWPORT.width / 2, 40);
  await sleep(1200);
}

async function waitForAnswer(page) {
  await page.getByRole('button', { name: 'Stop' }).waitFor({ timeout: 15_000 }).catch(() => {});
  await page.getByRole('button', { name: 'Send' }).waitFor({ timeout: 90_000 });
  await sleep(900);
}

async function runStep(page, step) {
  if (step.sleep) return sleep(step.sleep);
  if (step.click) return page.getByRole('button', { name: step.click }).last().click();
  if (step.waitAnswer) return waitForAnswer(page);
  if (step.settleNew) {
    // Waits for the answer to the message the last step sent: its component appears, then settles.
    const n = await page.locator('figure[role="figure"]').count();
    return page.waitForFunction(
      (n) => document.querySelectorAll('figure[role="figure"]')[n]?.getAttribute('aria-busy') === 'false',
      n,
      { timeout: 60_000 },
    );
  }
  if (step.drag) return drag(page, step.drag.slider, step.drag.to, step.drag.ms ?? 1200);
}

/** Captions and the end card, rendered as transparent PNGs with the app's own fonts and tokens. */
async function renderLayers(browser, scenes, end, colors) {
  const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, colorScheme: THEME });
  await context.addInitScript((theme) => localStorage.setItem('unfold-theme', theme), THEME);
  const page = await context.newPage();
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);

  const shoot = async (html, { width, height, transparent }) => {
    await page.evaluate(
      ({ html, width, height, transparent }) => {
        document.body.innerHTML = `<div id="reel-layer" style="position:fixed;left:0;top:0;width:${width}px;height:${height}px;${transparent ? '' : 'background:var(--background);'}">${html}</div>`;
        document.body.style.background = 'transparent';
        document.documentElement.style.background = 'transparent';
      },
      { html, width, height, transparent },
    );
    await page.evaluate(() => document.fonts.ready);
    await sleep(60);
    const png = await page.locator('#reel-layer').screenshot({ omitBackground: transparent, type: 'png' });
    return png.toString('base64');
  };

  const layers = [];
  for (const [i, s] of scenes.entries()) {
    const t1 = i + 1 < scenes.length ? scenes[i + 1].t0 : end;
    const png = await shoot(
      `<div style="height:100%;display:flex;align-items:center;justify-content:center;padding:28px 64px 0;font-family:var(--font-mona),sans-serif;font-size:52px;line-height:1.1;font-weight:620;letter-spacing:-0.028em;color:var(--foreground);text-align:center;text-wrap:balance">${escape(s.caption)}</div>`,
      { width: W, height: BAND, transparent: true },
    );
    layers.push({ png, x: 0, y: 0, t0: i === 0 ? 0 : s.t0 + 60, t1: t1 - 40, fadeIn: i === 0 ? 1 : 260, fadeOut: 180 });
  }
  const card = await shoot(
    `<div style="height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;font-family:var(--font-mona),sans-serif;color:var(--foreground);text-align:center">
       <div style="font-size:148px;font-weight:680;letter-spacing:-0.05em;line-height:1">${escape(END_CARD.wordmark)}</div>
       <div style="margin-top:28px;font-size:46px;font-weight:480;letter-spacing:-0.02em;color:var(--muted-fg)">${escape(END_CARD.tagline)}</div>
       <div style="margin-top:88px;display:flex;gap:18px;font-size:28px;color:var(--fg-subtle)">${END_CARD.facts
         .map((f) => `<span>${escape(f)}</span>`)
         .join('<span style="opacity:.4">·</span>')}</div>
       <div style="margin-top:28px;font-family:var(--font-martian),monospace;font-size:30px;letter-spacing:-0.01em">${escape(END_CARD.url)}</div>
     </div>`,
    { width: W, height: H, transparent: false },
  );
  layers.push({ png: card, x: 0, y: 0, t0: end, t1: end + END_CARD.ms + 1000, fadeIn: 420, fadeOut: 1 });
  await context.close();
  void colors;
  return layers;
}

/** Writes a PNG every 2 s from the finished MP4, decoded by Chrome, to review the cut. */
async function stills(browser, bytes, durationMs, name) {
  const page = await browser.newPage();
  const url = new URL('/__unfold-stills', BASE).href;
  await page.route(url, (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><video muted playsinline></video>' }));
  await page.goto(url);
  await page.evaluate((b64) => {
    const v = document.querySelector('video');
    v.src = URL.createObjectURL(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], { type: 'video/mp4' }));
    return new Promise((r) => (v.onloadeddata = r));
  }, bytes.toString('base64'));
  for (let t = 0.5; t * 1000 < durationMs; t += 2) {
    const data = await page.evaluate(async (t) => {
      const v = document.querySelector('video');
      v.currentTime = t;
      await new Promise((r) => (v.onseeked = r));
      const c = document.createElement('canvas');
      c.width = v.videoWidth / 2;
      c.height = v.videoHeight / 2;
      c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
      return c.toDataURL('image/png').split(',')[1];
    }, t);
    await writeFile(new URL(`${name}-${String(Math.round(t * 10)).padStart(3, '0')}.png`, OUT), Buffer.from(data, 'base64'));
  }
  await page.close();
}

const escape = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

await main();
