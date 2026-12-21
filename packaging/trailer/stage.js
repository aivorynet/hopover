// Hopover trailer stage: the real app screens + a camera, a cursor and overlay type, all driven by one clock.
// Hopover is WPF, not a web page: shots.ps1 renders each screen state with sample data to out/shots/<state>.png (2x)
// plus <state>.json with the boxes of the named elements. The stage crossfades the states on the cut's timeline and
// the camera aims at those boxes. render.mjs calls stage.seek(t) frame by frame; ?play=1 plays it in a browser.
// Deterministic: everything on screen is a pure function of t (the camera spring integrates t in order).

const q = new URLSearchParams(location.search);
const CUT = q.get('cut') || 'master';
const LANG = q.get('lang') || 'en';
const cut = (await import(`/trailer/cuts/${CUT}.js`)).default;
if (cut.look) document.documentElement.classList.add('look-' + cut.look); // stage.css: how the app window sits on the stage
if (cut.vert) document.documentElement.classList.add('vert');
const L = cut.layout(LANG);
const AW = 1280, AH = 800; // the app window in DIPs (the shots are 2x)

const $ = (s) => document.querySelector(s);
const chrome = document.getElementById('chrome');
const stage = $('#stage'), screen = $('#screen'), app = $('#app'), fx = $('#fx'), cursor = $('#cursor'), ring = $('#ring'), sub = $('#sub');
document.documentElement.style.setProperty('--W', L.w + 'px');
document.documentElement.style.setProperty('--H', L.h + 'px');
if (q.get('safe') === '1') { const s = $('#safe'); s.classList.add('on'); for (const r of L.safe ?? []) { const d = document.createElement('div'); Object.assign(d.style, { left: r[0] + 'px', top: r[1] + 'px', width: r[2] + 'px', height: r[3] + 'px' }); s.append(d); } }

// ---------- easing and helpers ----------
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = { io: (x) => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2), out: (x) => 1 - Math.pow(1 - x, 3), in: (x) => x * x * x, back: (x) => 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2), lin: (x) => x };
const prog = (t, a, b, e = ease.io) => e(clamp((t - a) / (b - a)));
const lerp = (a, b, p) => a + (b - a) * p;

// ---------- screen states: {state: {img, boxes}} ----------
const states = {};
async function loadState(name) {
  const img = new Image();
  img.src = `/trailer/out/shots/${name}.png`;
  await img.decode();
  const boxes = await (await fetch(`/trailer/out/shots/${name}.json`)).json();
  app.append(img);
  states[name] = { img, boxes };
}

const S = { t: 0, L, LANG, fx, ease, prog, lerp, clamp };
// box(state, name, i) -> {x, y, w, h, cx, cy} in app px, or null
S.box = (state, name, i = 0) => {
  const b = states[state]?.boxes[name]?.[i];
  return b ? { x: b[0], y: b[1], w: b[2], h: b[3], cx: b[0] + b[2] / 2, cy: b[1] + b[3] / 2 } : null;
};
S.R = {
  union(...rs) {
    rs = rs.flat().filter(Boolean);
    if (!rs.length) return null;
    const x = Math.min(...rs.map((r) => r.x)), y = Math.min(...rs.map((r) => r.y));
    const x2 = Math.max(...rs.map((r) => r.x + r.w)), y2 = Math.max(...rs.map((r) => r.y + r.h));
    return { x, y, w: x2 - x, h: y2 - y };
  },
};
// The state shown at t: the last timeline entry that has started; it fades in over the one before it.
const timeline = cut.screens(LANG).sort((a, b) => a[0] - b[0]);
S.stateAt = (t) => { let s = timeline[0][1]; for (const [at, st] of timeline) if (t >= at) s = st; return s; };
function applyScreens(t) {
  let cur = -1;
  for (let i = 0; i < timeline.length; i++) if (t >= timeline[i][0]) cur = i;
  const show = {};
  if (cur < 0) show[timeline[0][1]] = 1;
  else {
    const [at, st, fade = .22] = timeline[cur];
    if (cur > 0) show[timeline[cur - 1][1]] = 1;
    show[st] = Math.max(show[st] ?? 0, prog(t, at, at + fade, ease.out));
  }
  const top = cur >= 0 ? timeline[cur][1] : timeline[0][1];
  for (const [name, s] of Object.entries(states)) { s.img.style.opacity = show[name] ?? 0; s.img.style.zIndex = name === top ? 2 : 1; }
  if (chrome.dataset.st !== top) { chrome.dataset.st = top; chrome.style.backgroundImage = `url(${states[top].img.src})`; } // the title bar of the state on top
}

// ---------- camera: {cx, cy, z} in app px; z = 1 shows the whole app in the screen box ----------
// Shot camera: cut.shots(t, S) -> { region: () => rect, pad, zmax } or { cam: {cx, cy, z} }. The camera follows the
// region with a critically damped spring (no jumps, no overshoot); a seek jump snaps.
const spring = { x: null, v: { cx: 0, cy: 0, lz: 0 }, t: null, target: null };
function shotTarget(t, sr) {
  const s = cut.shots(t, S);
  const zmin = cut.zmin ?? 1;                              // > 1 when the screen box is taller than the app (9:16)
  if (s.cam) return { cx: s.cam.cx, cy: s.cam.cy, lz: Math.log(Math.max(zmin, s.cam.z)) };
  const r = s.region();
  if (!r) return spring.target ?? { cx: AW / 2, cy: AH / 2, lz: 0 };
  const pad = s.pad ?? 60;
  const v = view(sr), visH = (v.h * AW) / sr.w;            // app px visible in height at z = 1 (below the title bar, above the platform UI)
  const z = clamp(Math.min(AW / (r.w + 2 * pad), visH / (r.h + 2 * pad)), zmin, Math.max(zmin, s.zmax ?? 2.2));
  return { cx: r.x + r.w / 2, cy: r.y + r.h / 2 + (s.dy ?? 0), lz: Math.log(z) };
}
function springCamera(t, sr) {
  const T = shotTarget(t, sr);
  spring.target = T;
  const dt = spring.t == null ? 0 : t - spring.t;
  const snap = (cut.snaps ?? []).some((s) => spring.t != null && spring.t < s && t >= s); // a hard cut: no pan
  spring.t = t;
  if (spring.x == null || dt <= 0 || dt > .5 || snap) { spring.x = { ...T }; spring.v = { cx: 0, cy: 0, lz: 0 }; }
  else {
    const w = cut.omega ?? 6.5, n = 6, h = dt / n;
    for (let i = 0; i < n; i++) for (const k of ['cx', 'cy', 'lz']) {
      const a = w * w * (T[k] - spring.x[k]) - 2 * w * spring.v[k];
      spring.v[k] += a * h; spring.x[k] += spring.v[k] * h;
    }
  }
  return { cx: spring.x.cx, cy: spring.x.cy, z: Math.exp(spring.x.lz) };
}

// The part of the screen box the camera aims into: below the pinned title bar, above L.viewBottom (stage px).
const CHROME = 56; // the window title bar, app px
function view(sr) { const top = cut.look === 'bleed' ? CHROME * sr.w / AW : 0; return { top, h: sr.h - top - (L.viewBottom ?? 0) }; }
function applyCamera(t) {
  const sr = L.screenAt ? L.screenAt(t, S) : L.screen;
  const c = springCamera(t, sr);
  Object.assign(screen.style, { left: sr.x + 'px', top: sr.y + 'px', width: sr.w + 'px', height: sr.h + 'px', opacity: sr.o ?? 1, transform: sr.tf ?? '' });
  const k = (sr.w / AW) * c.z;
  const v = view(sr);
  let tx = sr.w / 2 - c.cx * k, ty = v.top + v.h / 2 - c.cy * k;
  if (v.top) Object.assign(chrome.style, { width: sr.w + 'px', height: v.top + 'px', backgroundSize: sr.w + 'px auto' });
  tx = clamp(tx, Math.min(0, sr.w - AW * k), 0); ty = clamp(ty, Math.min(0, sr.h - AH * k), v.top ? v.top - CHROME * k : 0); // the zoomed title bar stays behind the pinned one
  app.style.transform = `translate(${tx}px, ${ty}px) scale(${k})`;
  S.cam = { sr, k, tx, ty };
  if (q.get('debug') === '1') {                            // draws the region the camera aims at
    const sh = cut.shots(t, S), r = sh.region ? sh.region() : null;
    let d = document.getElementById('dbg'); if (!d) { d = document.createElement('div'); d.id = 'dbg'; d.style.cssText = 'position:absolute;outline:3px solid #c63d0c;pointer-events:none'; stage.append(d); }
    if (r) { const p = S.toStage(r.x, r.y); Object.assign(d.style, { display: 'block', left: p.x + 'px', top: p.y + 'px', width: r.w * k + 'px', height: r.h * k + 'px' }); } else d.style.display = 'none';
  }
}
// app px -> stage px with the current camera
S.toStage = (x, y) => ({ x: S.cam.sr.x + S.cam.tx + x * S.cam.k, y: S.cam.sr.y + S.cam.ty + y * S.cam.k });

// ---------- cursor: cut.cursor(t, S) -> {x, y (app px), o, press, ring} ----------
function applyCursor(t) {
  const c = cut.cursor ? cut.cursor(t, S) : null;
  if (!c) { cursor.style.opacity = 0; ring.style.opacity = 0; return; }
  const p = S.toStage(c.x, c.y);
  Object.assign(cursor.style, { opacity: c.o ?? 1, transform: `translate(${p.x - 3}px, ${p.y - 2}px) scale(${c.press ? .86 : 1})` });
  if (c.ring != null && c.ring < 1) Object.assign(ring.style, { left: p.x + 'px', top: p.y + 'px', opacity: (1 - c.ring) * (c.o ?? 1), transform: `scale(${.3 + c.ring})` });
  else ring.style.opacity = 0;
}

// ---------- subtitles from the cut's cue list ----------
function applySub(t) {
  if (!L.sub || !cut.subs) { sub.style.opacity = 0; return; }
  const c = cut.subs(LANG).find((s) => t >= s.a && t < s.b);
  if (!c) { sub.style.opacity = 0; return; }
  if (sub.dataset.k !== String(c.a)) { sub.dataset.k = String(c.a); sub.innerHTML = `<span>${c.text}</span>`; }
  Object.assign(sub.style, { opacity: prog(t, c.a, c.a + .15) * (1 - prog(t, c.b - .12, c.b)), top: L.sub.y + 'px' });
  sub.style.setProperty('--subsize', L.sub.size + 'px');
}

// ---------- boot ----------
async function boot() {
  const fams = ['Hop Display Black', 'Hop Display', 'Hop Body', 'Hop Body Semi', 'Hop Mono Semi'];
  await Promise.all(fams.map((f) => document.fonts.load(`40px "${f}"`)));
  const missing = fams.filter((f) => !document.fonts.check(`40px "${f}"`) || ![...document.fonts].some((ff) => ff.family.replace(/"/g, '') === f && ff.status === 'loaded'));
  if (missing.length) throw new Error('fonts not loaded (run shots.ps1): ' + missing.join(', '));
  await Promise.all([...new Set(timeline.map((s) => s[1]))].map(loadState));
  cut.build(LANG, S);
  await new Promise((r) => setTimeout(r, 200));
}

async function seek(t) {
  S.t = t;
  applyScreens(t);
  applyCamera(t);
  cut.frame(t, S);
  applyCursor(t);
  applySub(t);
  return t;
}

try { await boot(); } catch (e) { console.error(String(e)); window.stage = { ready: false, error: String(e) }; throw e; }
window.stage = { seek, duration: cut.duration, w: L.w, h: L.h, fps: cut.fps ?? 30, ready: true, errors: [] };
if (q.get('play') === '1') {
  const t0 = performance.now();
  const loop = async () => { const t = (performance.now() - t0) / 1000; await seek(Math.min(t, cut.duration)); if (t < cut.duration) requestAnimationFrame(loop); };
  loop();
} else if (q.has('t')) await seek(Number(q.get('t')));
