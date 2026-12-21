// Renders a cut frame by frame in headless Edge and encodes it with ffmpeg.
//   node render.mjs --cut master --lang en [--from 0 --to 30] [--audio mix.wav] [--out out/x.mp4]
//   node render.mjs --cut master --lang en --stills 1,5.5,12 [--safe]     PNG stills for a quick look
// Needs a built app (app/dist): npm run build in app/ (the trailer switch is ?trailer=1 in the fixture).
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { Browser, serve } from './lib/browser.mjs';

const { values: a } = parseArgs({ options: {
  cut: { type: 'string', default: 'master' }, lang: { type: 'string', default: 'en' },
  from: { type: 'string' }, to: { type: 'string' }, fps: { type: 'string' },
  stills: { type: 'string' }, scale: { type: 'string', default: '1' }, safe: { type: 'boolean', default: false }, debug: { type: 'boolean', default: false },
  audio: { type: 'string' }, out: { type: 'string' }, crf: { type: 'string', default: '16' },
} });
const OUT = resolve(import.meta.dirname, 'out');
mkdirSync(OUT, { recursive: true });

const { srv, port } = await serve();
const b = new Browser();
const t0 = Date.now();
try {
  // the window must be the stage size; ask the cut for it first
  await b.start(1920, 1080);
  const url = `http://127.0.0.1:${port}/trailer/stage.html?cut=${a.cut}&lang=${a.lang}${a.safe ? '&safe=1' : ''}${a.debug ? '&debug=1' : ''}`;
  await b.goto(url);
  await b.waitFor('window.stage && window.stage.ready', 60000);
  const st = await b.ev('({w: stage.w, h: stage.h, d: stage.duration, fps: stage.fps})');
  if (st.w !== 1920 || st.h !== 1080) {
    await b.send('Emulation.setDeviceMetricsOverride', { width: st.w, height: st.h, deviceScaleFactor: 1, mobile: false });
    await b.goto(url);
    await b.waitFor('window.stage && window.stage.ready', 60000);
  }
  if (a.scale !== '1') {
    await b.send('Emulation.setDeviceMetricsOverride', { width: st.w, height: st.h, deviceScaleFactor: Number(a.scale), mobile: false });
    await b.goto(url);
    await b.waitFor('window.stage && window.stage.ready', 60000);
  }
  const fps = Number(a.fps ?? st.fps);

  if (a.stills) {
    for (const s of a.stills.split(',').map(Number)) {
      await b.ev(`stage.seek(${s})`);
      await new Promise((r) => setTimeout(r, 1500)); // the app recalculates totals after a short delay
      await b.ev(`stage.seek(${s})`);
      const f = join(OUT, `${a.cut}-${a.lang}-${String(s).replace('.', '_')}.png`);
      writeFileSync(f, await b.shot('png'));
      console.log(f);
    }
  } else {
    const from = Number(a.from ?? 0), to = Number(a.to ?? st.d);
    const n = Math.round((to - from) * fps);
    const out = a.out ? resolve(a.out) : join(OUT, `${a.cut}-${a.lang}.mp4`);
    mkdirSync(dirname(out), { recursive: true });
    const audio = a.audio ? ['-i', resolve(a.audio)] : ['-f', 'lavfi', '-i', 'anullsrc=channel_layout=stereo:sample_rate=48000'];
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', ...audio,
      '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', a.crf, '-pix_fmt', 'yuv420p', '-r', String(fps),
      '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', '-shortest', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = new Promise((r, j) => ff.on('exit', (c) => (c === 0 ? r() : j(new Error('ffmpeg ' + c)))));
    // seek through the frames before `from` so the app state is right
    for (let t = 0; t < from; t += 1 / fps) await b.ev(`stage.seek(${t})`);
    for (let i = 0; i < n; i++) {
      const t = from + i / fps;
      await b.ev(`stage.seek(${t})`);
      const jpg = await b.shot('jpeg', 95);
      if (!ff.stdin.write(jpg)) await new Promise((r) => ff.stdin.once('drain', r));
      if (i % 60 === 0) process.stdout.write(`\r${a.cut}-${a.lang} ${t.toFixed(1)}s / ${to}s`);
    }
    ff.stdin.end();
    await done;
    console.log(`\n${out} (${n} frames, ${b.retries ?? 0} screenshot retries, ${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  }
  if (b.errors.length) console.log('PAGE ERRORS:\n' + [...new Set(b.errors)].slice(0, 10).join('\n'));
} finally { await b.close(); srv.close(); }
