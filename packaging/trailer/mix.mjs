// Audio for a cut: UI sounds (made here with ffmpeg, no samples from others) + an optional licensed music bed.
//   node mix.mjs --cut master [--music track.mp3] [--music-db -16] [--out out/master-mix.wav]
// Output: WAV 48 kHz stereo; render.mjs --audio puts it into the MP4 as AAC-LC.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const { values: a } = parseArgs({ options: { cut: { type: 'string', default: 'master' }, music: { type: 'string' }, 'music-db': { type: 'string', default: '-3' }, out: { type: 'string' } } });
const DIR = import.meta.dirname, SFX = join(DIR, 'out', 'sfx');
mkdirSync(SFX, { recursive: true });
const ff = (args) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: 'inherit' });

// sound name -> lavfi graph (mono 48 kHz)
const SOUNDS = {
  key0: 'anoisesrc=d=0.035:c=pink:a=0.9:seed=1,highpass=f=1400,lowpass=f=5200,afade=t=out:st=0.004:d=0.031,volume=0.55',
  key1: 'anoisesrc=d=0.035:c=pink:a=0.9:seed=2,highpass=f=1700,lowpass=f=6000,afade=t=out:st=0.004:d=0.031,volume=0.5',
  key2: 'anoisesrc=d=0.035:c=pink:a=0.9:seed=3,highpass=f=1200,lowpass=f=4600,afade=t=out:st=0.004:d=0.031,volume=0.6',
  click: 'anoisesrc=d=0.03:c=white:a=1:seed=4,bandpass=f=2600:w=1800,afade=t=out:st=0.002:d=0.028,volume=0.8',
  chime: 'sine=f=987.77:d=0.9,afade=t=out:st=0.01:d=0.89,volume=0.35[a];sine=f=1479.98:d=0.8,afade=t=out:st=0.01:d=0.79,volume=0.25,adelay=90[b];[a][b]amix=inputs=2:normalize=0',
  chime2: 'sine=f=783.99:d=1.4,afade=t=out:st=0.01:d=1.39,volume=0.3[a];sine=f=1174.66:d=1.3,afade=t=out:st=0.01:d=1.29,volume=0.22,adelay=110[b];sine=f=1567.98:d=1.2,afade=t=out:st=0.01:d=1.19,volume=0.14,adelay=220[c];[a][b][c]amix=inputs=3:normalize=0',
  whoosh: 'anoisesrc=d=0.6:c=pink:a=0.8:seed=5,bandpass=f=900:w=1400,afade=t=in:d=0.35:curve=qsin,afade=t=out:st=0.35:d=0.25,volume=0.5',
  thump: 'sine=f=110:d=0.5,afade=t=out:st=0.005:d=0.49,volume=0.7',
};
for (const [n, g] of Object.entries(SOUNDS)) {
  const f = join(SFX, n + '.wav');
  if (!existsSync(f)) ff(['-filter_complex', g, '-ar', '48000', '-ac', '1', f]);
}

const cut = (await import(`./cuts/${a.cut}.js`)).default;
const ev = cut.sfx ? cut.sfx() : [];
const dur = cut.duration;
const inputs = ev.flatMap((e) => ['-i', join(SFX, e.s + '.wav')]);
const parts = ev.map((e, i) => `[${i}:a]adelay=${Math.round(e.at * 1000)}:all=1[e${i}]`);
// UI sounds: mono, then centred in stereo, +3 dB so they read over the music
parts.push(`${ev.map((_, i) => `[e${i}]`).join('')}amix=inputs=${ev.length}:normalize=0:duration=longest,volume=3dB,apad=whole_dur=${dur},atrim=0:${dur},pan=stereo|c0=c0|c1=c0[ui]`);
let last = '[ui]';
if (a.music) {
  inputs.push('-i', resolve(a.music));
  parts.push(`[${ev.length}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=${a['music-db']}dB,apad=whole_dur=${dur},atrim=0:${dur}[mus]`);
  parts.push(`[ui][mus]amix=inputs=2:normalize=0:duration=longest[m]`);
  last = '[m]';
}
parts.push(`${last}alimiter=limit=0.89:level=false[out]`);
const graph = parts.join(';');
const out = a.out ? resolve(a.out) : join(DIR, 'out', `${a.cut}-mix.wav`);
const tmp = out.replace(/\.wav$/, '.pre.wav');
ff([...inputs, '-filter_complex', graph, '-map', '[out]', '-ar', '48000', '-c:a', 'pcm_s16le', tmp]);
// loudness: measure, then one linear gain to -16 LUFS (true peak kept under -1 dBFS by the limiter)
const err = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', tmp, '-af', 'ebur128', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
const I = Number([...err.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].pop()?.[1]);
const gain = Number.isFinite(I) ? -16 - I : 0;
ff(['-i', tmp, '-af', `volume=${gain.toFixed(2)}dB,alimiter=limit=0.89:level=false`, '-ar', '48000', '-c:a', 'pcm_s16le', out]);
rmSync(tmp);
console.log(`loudness ${I.toFixed(1)} LUFS -> gain ${gain.toFixed(1)} dB`);
console.log(out, `(${ev.length} sounds${a.music ? ' + music' : ''})`);
