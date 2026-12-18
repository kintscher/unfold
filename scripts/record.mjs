#!/usr/bin/env node
/**
 * Records the playground's Demo-mode answers as GIFs for the README.
 *
 *   pnpm dev                 # in another terminal
 *   pnpm record              # every clip
 *   pnpm record hero rome    # only these clips
 *   pnpm record --mp4 ev     # an H.264 MP4 at 2× instead of a GIF (needs Google Chrome)
 *
 * Frames come from Chrome's screencast (only painted frames, with timestamps),
 * share one global palette, and unchanged pixels become transparent, so the
 * GIFs stay small and flicker-free.
 */
import gifenc from 'gifenc';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';
import { drag, press, sleep, waitForAnswer as waitFor } from './lib/drive.mjs';
import { encodeMp4 } from './lib/mp4.mjs';

const { applyPalette, GIFEncoder, quantize } = gifenc;

const BASE = process.env.UNFOLD_URL ?? 'http://localhost:3210';
const OUT = process.env.UNFOLD_OUT ? new URL(`${process.env.UNFOLD_OUT.replace(/\/?$/, '/')}`, `file://${process.cwd()}/`) : new URL('../docs/media/', import.meta.url);
const MP4 = process.argv.includes('--mp4');
const VIEWPORT = { width: 1200, height: 780 };
const SCALE = 0.75; // hero GIF width: 900
const GALLERY = 0.6; // gallery GIF width: 720
const MIN_FRAME_MS = 40; // cap at 25 fps
const SETTLE_MS = 2200; // let the last animations finish before cutting

/**
 * Each clip is a fresh conversation: prompts are sent one after another, then `after` runs.
 * The first nine follow the playground's featured examples.
 */
const CLIPS = {
  hero: {
    prompts: ['Draw the first voyage around the world', 'I’m 28 and can save €400 a month. What will I have at 65?'],
    after: (page) => drag(page, 'Yearly return', 0.9, 1600),
    intro: true,
    height: 1000,
  },
  voyager: { prompts: ['How far away is Voyager 1 right now?'], scale: GALLERY },
  magellan: { prompts: ['Draw the first voyage around the world'], height: 1000, scale: GALLERY },
  calculator: {
    prompts: ['I’m 28 and can save €400 a month. What will I have at 65?'],
    after: (page) => drag(page, 'Monthly saving', 0.45, 1400),
    height: 960,
    scale: GALLERY,
  },
  tradeoff: {
    prompts: ['Zurich, Berlin or Lisbon: where should a software engineer move?'],
    after: async (page) => {
      await drag(page, 'How much Salary matters', 0, 1000);
      await sleep(700);
      await drag(page, 'How much Weather matters', 1, 1000);
    },
    height: 960,
    scale: GALLERY,
  },
  context: { prompts: ['How fast did LLM context windows grow?'], scale: GALLERY },
  deepmind: { prompts: ['From AlphaGo to a Nobel Prize: the milestones'], height: 960, scale: GALLERY },
  quiz: {
    prompts: ['Quiz me: which came first?'],
    after: async (page) => {
      await press(page, /Oxford University/);
      await sleep(2200);
      await press(page, /^Next/);
      await sleep(1400);
    },
    scale: GALLERY,
  },
  tree: {
    prompts: ['My monstera’s leaves are turning yellow. Why?'],
    after: (page) => press(page, /Root rot/),
    height: 960,
    scale: GALLERY,
  },
  schedule: { prompts: ['Plan my week to prepare for a system-design interview'], height: 960, scale: GALLERY },
  table: {
    prompts: ['The world’s 10 busiest airports'],
    after: (page) => press(page, /Sort by vs 2023/),
    height: 960,
    scale: GALLERY,
  },
  lisbon: {
    prompts: ['Plan me a weekend in Lisbon'],
    // The pick becomes the next user message, and the map builds.
    after: async (page) => {
      await press(page, /Sunset viewpoints/);
      await waitForAnswer(page, SETTLE_MS);
    },
    height: 1000,
    scale: GALLERY,
  },
  planets: { prompts: ['Moon, Mars or Venus: where could we live?'], scale: GALLERY },
  lhc: { prompts: ['The Large Hadron Collider in numbers'], scale: GALLERY },
  rubik: {
    prompts: ['Teach me to solve a Rubik’s Cube'],
    after: async (page) => {
      await press(page, /white cross/i);
      await sleep(500);
      await press(page, /white corners/i);
    },
    height: 960,
    scale: GALLERY,
  },
  ev: { prompts: ['How has the global EV market share grown since 2015?'], scale: GALLERY },
  light: {
    prompts: ['I’m 28 and can save €400 a month. What will I have at 65?'],
    after: (page) => drag(page, 'Yearly return', 0.85, 1400),
    theme: 'light',
    height: 960,
    scale: GALLERY,
  },
};

const waitForAnswer = (page) => waitFor(page, SETTLE_MS);

/** Headless screencasts come at 1× unless the scale factor is forced at launch as well. */
async function launch(dpr = 1) {
  const args = dpr === 1 ? [] : [`--force-device-scale-factor=${dpr}`];
  try {
    return await chromium.launch({ channel: 'chrome', args });
  } catch {
    if (MP4) throw new Error('MP4 recording needs Google Chrome (Chromium has no H.264 encoder).');
    return await chromium.launch({ args });
  }
}

async function record(browser, name, clip) {
  const viewport = { width: clip.width ?? VIEWPORT.width, height: clip.height ?? VIEWPORT.height };
  const dpr = MP4 ? (clip.dpr ?? 2) : 1;
  const context = await browser.newContext({ viewport, deviceScaleFactor: dpr, colorScheme: clip.theme ?? 'dark' });
  await context.addInitScript((theme) => {
    localStorage.setItem('unfold-model', 'demo');
    localStorage.setItem('unfold-theme', theme);
  }, clip.theme ?? 'dark');
  const page = await context.newPage();
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.getByText('Answers you can see.').waitFor();
  if (!clip.intro) await sleep(1400); // skip the headline animation

  const cdp = await context.newCDPSession(page);
  const frames = [];
  cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    frames.push({ data, t: metadata.timestamp * 1000 });
    cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  const scale = MP4 ? dpr : (clip.scale ?? SCALE);
  await cdp.send('Page.startScreencast', {
    format: MP4 ? 'jpeg' : 'png',
    quality: 92,
    maxWidth: Math.round(viewport.width * scale),
    maxHeight: Math.round(viewport.height * scale),
  });
  await sleep(clip.intro ? 1600 : 500);

  const input = page.locator('#composer-input');
  for (const prompt of clip.prompts) {
    await input.click();
    await input.pressSequentially(prompt, { delay: 28 });
    await sleep(250);
    await input.press('Enter');
    await waitForAnswer(page);
  }
  if (clip.after) {
    await clip.after(page);
    await sleep(SETTLE_MS);
  }
  await cdp.send('Page.stopScreencast');
  await context.close();
  return MP4 ? encodeVideo(browser, name, frames) : encode(name, frames);
}

async function encodeVideo(browser, name, frames) {
  const { bytes, width, height } = await encodeMp4(browser, frames, { origin: BASE, fps: 30 });
  await mkdir(OUT, { recursive: true });
  await writeFile(new URL(`${name}.mp4`, OUT), bytes);
  const secs = (frames[frames.length - 1].t - frames[0].t) / 1000;
  console.log(`${name}.mp4  ${width}×${height}  ${secs.toFixed(1)} s  ${(bytes.length / 1e6).toFixed(1)} MB`);
}

async function encode(name, frames) {
  if (frames.length < 2) throw new Error(`${name}: no frames captured`);
  // Drop frames that come faster than the cap, carrying their time forward.
  const kept = [frames[0]];
  for (const f of frames.slice(1)) if (f.t - kept[kept.length - 1].t >= MIN_FRAME_MS) kept.push(f);

  if (process.env.UNFOLD_FRAMES) {
    // Debug: save a few frames as PNG to check what was captured.
    const dir = new URL(`${process.env.UNFOLD_FRAMES.replace(/\/?$/, '/')}`, `file://${process.cwd()}/`);
    await mkdir(dir, { recursive: true });
    for (const p of [0.2, 0.4, 0.6, 0.8, 1]) {
      const f = kept[Math.min(kept.length - 1, Math.round(p * (kept.length - 1)))];
      await writeFile(new URL(`${name}-${Math.round(p * 100)}.png`, dir), Buffer.from(f.data, 'base64'));
    }
  }
  const decoded = kept.map((f) => PNG.sync.read(Buffer.from(f.data, 'base64')));
  const { width, height } = decoded[0];
  const same = decoded.filter((d) => d.width === width && d.height === height);

  // One palette for the whole clip (255 colors + 1 transparent), sampled across it.
  const samples = [0, 0.25, 0.5, 0.75, 1].map((p) => same[Math.min(same.length - 1, Math.round(p * (same.length - 1)))]);
  const sample = new Uint8Array(samples.reduce((n, s) => n + s.data.length, 0));
  samples.reduce((o, s) => (sample.set(s.data, o), o + s.data.length), 0);
  const palette = quantize(sample, 255);
  const TRANSPARENT = palette.length;
  palette.push([0, 0, 0]);

  const gif = GIFEncoder();
  let prev = null;
  for (let i = 0; i < same.length; i++) {
    const index = applyPalette(same[i].data, palette.slice(0, TRANSPARENT));
    const out = new Uint8Array(index);
    if (prev) for (let p = 0; p < out.length; p++) if (index[p] === prev[p]) out[p] = TRANSPARENT;
    const next = kept[i + 1];
    const delay = next ? Math.max(20, Math.round(next.t - kept[i].t)) : 1200;
    gif.writeFrame(out, width, height, {
      palette: i === 0 ? palette : undefined,
      delay,
      transparent: i > 0,
      transparentIndex: TRANSPARENT,
      dispose: 1,
    });
    prev = index;
  }
  gif.finish();
  const bytes = gif.bytes();
  await mkdir(OUT, { recursive: true });
  const file = new URL(`${name}.gif`, OUT);
  await writeFile(file, bytes);
  const secs = (kept[kept.length - 1].t - kept[0].t) / 1000;
  console.log(`${name}.gif  ${width}×${height}  ${same.length} frames  ${secs.toFixed(1)} s  ${(bytes.length / 1e6).toFixed(1)} MB`);
}

const wanted = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const names = wanted.length ? wanted : Object.keys(CLIPS);
const unknown = names.filter((n) => !CLIPS[n]);
if (unknown.length) {
  console.error(`Unknown clip(s): ${unknown.join(', ')}. Available: ${Object.keys(CLIPS).join(', ')}`);
  process.exit(1);
}

for (const name of names) {
  const clip = CLIPS[name];
  const browser = await launch(MP4 ? (clip.dpr ?? 2) : 1);
  try {
    await record(browser, name, clip);
  } finally {
    await browser.close();
  }
}
