/**
 * Encodes screencast frames into an H.264 MP4 inside Chrome itself (WebCodecs + Mediabunny),
 * so recording needs no ffmpeg. Requires Google Chrome (Chromium builds lack H.264 encoding).
 */
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

/**
 * Opens a page that can encode: WebCodecs needs a secure context, so it is served on the
 * app's localhost origin (about:blank is not one) without touching the app.
 */
async function openEncoder(browser, origin, { width, height, fps, bitrate }) {
  const lib = await readFile(require.resolve('mediabunny').replace(/[^/]+$/, 'mediabunny.min.mjs'));
  const page = await browser.newPage();
  const url = new URL('/__unfold-encoder', origin).href;
  await page.route(url, (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>encoder</title>' }));
  await page.goto(url);
  await page.addScriptTag({
    type: 'module',
    content: `import * as M from 'data:text/javascript;base64,${lib.toString('base64')}'; window.MB = M;`,
  });
  await page.waitForFunction(() => 'MB' in window);
  await page.evaluate(
    async ({ width, height, fps, bitrate }) => {
      const { Output, Mp4OutputFormat, BufferTarget, CanvasSource } = window.MB;
      // H.264 needs even dimensions.
      const canvas = new OffscreenCanvas(width & ~1, height & ~1);
      const ctx = canvas.getContext('2d');
      const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() });
      const source = new CanvasSource(canvas, { codec: 'avc', bitrate, keyFrameInterval: 2 });
      output.addVideoTrack(source, { frameRate: fps });
      await output.start();
      const bitmaps = new Map();
      window.enc = {
        output,
        source,
        canvas,
        ctx,
        n: 0,
        fps,
        bitmaps,
        async load(id, data, mime) {
          if (bitmaps.has(id)) return;
          const blob = await (await fetch(`data:${mime};base64,${data}`)).blob();
          bitmaps.set(id, await createImageBitmap(blob));
        },
        drop(keep) {
          for (const [id, b] of bitmaps) if (!keep.includes(id)) (b.close(), bitmaps.delete(id));
        },
        async emit(ticks = 1) {
          for (let k = 0; k < ticks; k++) {
            await source.add(this.n / this.fps, 1 / this.fps);
            this.n++;
          }
        },
      };
    },
    { width, height, fps, bitrate },
  );
  return {
    page,
    async finish() {
      const base64 = await page.evaluate(async () => {
        const { output } = window.enc;
        await output.finalize();
        const bytes = new Uint8Array(output.target.buffer);
        let s = '';
        for (let o = 0; o < bytes.length; o += 0x8000) s += String.fromCharCode(...bytes.subarray(o, o + 0x8000));
        return btoa(s);
      });
      return Buffer.from(base64, 'base64');
    },
  };
}

async function sizeOf(browser, data, mime) {
  const page = await browser.newPage();
  try {
    return await page.evaluate(
      async ({ data, mime }) => {
        const bitmap = await createImageBitmap(await (await fetch(`data:${mime};base64,${data}`)).blob());
        return { width: bitmap.width, height: bitmap.height };
      },
      { data, mime },
    );
  } finally {
    await page.close();
  }
}

/**
 * Plain recording: each frame fills the video.
 * @param {import('playwright').Browser} browser
 * @param {{ data: string, t: number }[]} frames base64 JPEG or PNG, `t` in ms
 * @param {{ origin: string, fps?: number, bitrate?: number, mime?: string, tailMs?: number }} options
 * @returns {Promise<{ bytes: Buffer, width: number, height: number }>}
 */
export async function encodeMp4(browser, frames, { origin, fps = 30, bitrate = 10e6, mime = 'image/jpeg', tailMs = 1200 }) {
  const size = await sizeOf(browser, frames[0].data, mime);
  const enc = await openEncoder(browser, origin, { ...size, fps, bitrate });
  try {
    // Resample to a constant frame rate: each tick shows the latest frame painted by then.
    const step = 1000 / fps;
    const end = frames[frames.length - 1].t + tailMs;
    let i = 0;
    for (let at = frames[0].t; at <= end; ) {
      while (i + 1 < frames.length && frames[i + 1].t <= at) i++;
      let ticks = 0;
      let next = at;
      const until = i + 1 < frames.length ? frames[i + 1].t : end + step;
      while (next < until && next <= end) (ticks++, (next += step));
      await enc.page.evaluate(
        async ({ data, mime, ticks }) => {
          const e = window.enc;
          await e.load('f', data, mime);
          e.ctx.drawImage(e.bitmaps.get('f'), 0, 0);
          e.drop([]);
          await e.emit(ticks);
        },
        { data: frames[i].data, mime, ticks: Math.max(1, ticks) },
      );
      at = next;
    }
    return { bytes: await enc.finish(), width: size.width & ~1, height: size.height & ~1 };
  } finally {
    await enc.page.close();
  }
}

/**
 * Composed reel: app frames inside a window on a canvas, with timed image layers
 * (captions, an end card) and short crossfades at cuts.
 *
 * @param {import('playwright').Browser} browser
 * @param {{ data: string, t: number }[]} frames app frames on the reel's timeline (ms from 0)
 * @param {{
 *   origin: string, width: number, height: number, durationMs: number,
 *   background: string, border?: string,
 *   app: { x: number, y: number, w: number, h: number, radius: number },
 *   layers: { png: string, x: number, y: number, t0: number, t1: number, fadeIn?: number, fadeOut?: number }[],
 *   cuts?: number[], crossfadeMs?: number, fps?: number, bitrate?: number, mime?: string,
 * }} o
 */
export async function encodeReel(browser, frames, o) {
  const { fps = 30, bitrate = 12e6, mime = 'image/jpeg', crossfadeMs = 220, cuts = [] } = o;
  const enc = await openEncoder(browser, o.origin, { width: o.width, height: o.height, fps, bitrate });
  try {
    for (const [k, l] of o.layers.entries()) {
      await enc.page.evaluate(({ id, png }) => window.enc.load(id, png, 'image/png'), { id: `L${k}`, png: l.png });
    }
    await enc.page.evaluate(({ background, border, app }) => Object.assign(window.enc, { background, border, app }), o);

    const frameAt = (t) => {
      let lo = 0;
      for (let i = 0; i < frames.length && frames[i].t <= t; i++) lo = i;
      return lo;
    };
    const ticks = Math.round((o.durationMs / 1000) * fps);
    let loaded = new Set();
    for (let n = 0; n < ticks; n++) {
      const t = (n * 1000) / fps;
      const cur = frameAt(t);
      // Crossfade from the last frame before a cut into the new scene.
      const cut = cuts.find((c) => t >= c && t - c < crossfadeMs);
      const prev = cut !== undefined ? frameAt(cut - 1) : null;
      const mix = cut !== undefined ? (t - cut) / crossfadeMs : 1;
      const layers = o.layers
        .map((l, k) => {
          if (t < l.t0 || t >= l.t1) return null;
          const a = Math.min(1, (t - l.t0) / (l.fadeIn ?? 1), (l.t1 - t) / (l.fadeOut ?? 1));
          return { id: `L${k}`, x: l.x, y: l.y, alpha: Math.max(0, Math.min(1, a)) };
        })
        .filter(Boolean);
      // Send each frame's bytes only once; the page keeps just the current and previous frames.
      const keepNow = [...new Set([cur, prev].filter((i) => i !== null && i >= 0))];
      const need = keepNow.filter((i) => !loaded.has(i));
      loaded = new Set(keepNow);
      await enc.page.evaluate(
        async ({ need, mime, cur, prev, mix, layers }) => {
          const e = window.enc;
          for (const { i, data } of need) await e.load(`F${i}`, data, mime);
          const { ctx, canvas, app } = e;
          ctx.globalAlpha = 1;
          ctx.fillStyle = e.background;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(app.x, app.y, app.w, app.h, app.radius);
          ctx.clip();
          if (prev !== null && mix < 1) {
            ctx.drawImage(e.bitmaps.get(`F${prev}`), app.x, app.y, app.w, app.h);
            ctx.globalAlpha = mix * mix * (3 - 2 * mix); // smoothstep
          }
          ctx.drawImage(e.bitmaps.get(`F${cur}`), app.x, app.y, app.w, app.h);
          ctx.restore();
          ctx.globalAlpha = 1;
          if (e.border) {
            ctx.strokeStyle = e.border;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(app.x - 1, app.y - 1, app.w + 2, app.h + 2, app.radius + 1);
            ctx.stroke();
          }
          for (const l of layers) {
            ctx.globalAlpha = l.alpha;
            ctx.drawImage(e.bitmaps.get(l.id), l.x, l.y);
          }
          ctx.globalAlpha = 1;
          const keep = [...layers.map((l) => l.id), `F${cur}`, ...(prev !== null ? [`F${prev}`] : [])];
          for (const [id, b] of e.bitmaps) if (id.startsWith('F') && !keep.includes(id)) (b.close(), e.bitmaps.delete(id));
          await e.emit(1);
        },
        {
          need: need.map((i) => ({ i, data: frames[i].data })),
          mime,
          cur,
          prev,
          mix,
          layers,
        },
      );
    }
    return { bytes: await enc.finish(), width: o.width & ~1, height: o.height & ~1 };
  } finally {
    await enc.page.close();
  }
}
