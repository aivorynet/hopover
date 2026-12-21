// Master trailer, 30 s: one timeline (screens, shots, cursor, sounds, music), two layouts. Storyboard: README.md.
// land = 16:9 (Microsoft Store, YouTube, website); vert = 9:16 (TikTok, YouTube Shorts, Reels): cuts/vertical.js.
// The screens are the real app states from shots.ps1 (out/shots); boxes are app px of the 1280x800 window.
import { T, el, headline, setHl, lede, show, kinetic, endCard, fitWidth, fitLede, coffeeNote } from './common.js';

// Positions in stage px. The 16:9 text sits in a column left of the screen; the 9:16 text is centred above it,
// in the band that TikTok and Shorts leave free (their UI covers the top 220 px, the bottom 480 px and a strip on the right).
export const FORMATS = {
  // The app window bleeds off the frame edges (no box): one hairline on the seam, its title bar pinned in view (stage.css).
  land: { W: 1920, H: 1080, SCREEN: { x: 760, y: 0, w: 1160, h: 1080 }, look: 'bleed',  calm: true, zmin: 1, label: { x: 712, y: 190, right: true },
    col: { x: 92, y: 270, w: 620, size: 84, free: 60, lede: 38 }, claims: 104, coffee: { d: 168, size: 38 }, end: { scale: 1 },
    safe: (W, H) => [[0, 0, W, H * .15], [0, H * .85, W, H * .15]] },
  vert: { W: 1080, H: 1920, SCREEN: { x: 0, y: 840, w: 1080, h: 1080 }, center: true, look: 'bleed',  calm: true, zmin: 1, viewBottom: 480, label: { x: 90, y: 802 },
    col: { x: 90, y: 240, w: 900, size: 100, free: 66, lede: 40 }, claims: 96, coffee: { d: 150, size: 36 }, end: { scale: .9 },
    safe: (W, H) => [[0, 0, W, 220], [0, 1440, W, 480], [970, 660, 110, 780]] },
};

// [time, state, fade]: the state fades in over the one before it
const SCREENS = [
  [0, 'welcome'], [3.45, 'scan-reading', .25], [5.0, 'scan-all', .3], [6.68, 'scan', .1], [8.75, 'share-open', .25],
  [10.12, 'connect-0', .02], [10.75, 'connect-1', .04], [11.15, 'connect-2', .04], [11.55, 'connect-3', .04], [12.22, 'connect', .18],
  [14.1, 'import-8', .02], [14.55, 'import-23', .15], [15.0, 'import-42', .15], [15.45, 'import-61', .15], [15.9, 'import-78', .15],
  [16.35, 'checkpoint', .02], [18.5, 'done', .02],
];
const TITLE = { x: 56, y: 86, w: 700, h: 80 }; // page title and its eyebrow (app px; the same on every page)
const CLICKS = [3.25, 6.58, 8.5, 12.1];
const TYPING = [[10.42, 10.74, 7], [10.82, 11.14, 6], [11.22, 11.54, 5]]; // "3-alpha", "-bravo", "-cafe"
const CURSOR_ON = [[2.2, 3.7], [5.5, 8.85], [11.5, 12.75]];

export function makeCut(F) {
const { W, H, SCREEN } = F;
const C = F.col;
return {
  duration: 30,
  fps: 30,
  // the app window is 1280x800; a taller screen box needs a minimum zoom so the window fills it
  look: F.look, vert: !!F.center,
  zmin: F.zmin ?? Math.max(1, (SCREEN.h * 1280) / (SCREEN.w * 800)),
  screens: () => SCREENS,
  layout: () => ({
    w: W, h: H, screen: SCREEN, viewBottom: F.viewBottom ?? 0,
    // Store: key info in the middle 70 % (top and bottom may be cropped)
    safe: F.safe(W, H),
    screenAt(t, S) {
      const { prog, ease, lerp } = S;
      const pin = prog(t, 0, .9, ease.out);               // slides in from the edge it bleeds off
      const pout = prog(t, 20.05, 20.5, ease.in);          // and leaves the same way
      const o = Math.min(1, .2 + pin) * (1 - prog(t, 20.3, 20.5));
      if (F.center) return { ...SCREEN, y: lerp(SCREEN.y + 90, SCREEN.y, pin) + pout * (H - SCREEN.y), o };
      return { ...SCREEN, x: lerp(SCREEN.x + 140, SCREEN.x, pin) + pout * (W - SCREEN.x), o };
    },
  }),

  build(lang, S) {
    const t = T[lang];
    const COL = C.w, Y = C.y, cen = !!F.center; // the text column (16:9: left of the screen; 9:16: centred above it)
    const H1 = (txt) => fitWidth(headline(S.fx, txt, cen ? { x: 0, y: Y, size: C.size, center: true, w: W } : { x: C.x, y: Y, size: C.size }), COL);
    // a lede is one line per text line, shrunk to the column; 9:16 centres it on the stage
    const L1 = (txt) => { const e = fitLede(lede(S.fx, txt, { x: cen ? C.x : C.x + 8, y: 0, size: C.lede, w: COL, center: cen }), COL); if (cen) Object.assign(e.style, { left: 0, width: W + 'px' }); return e; };
    S.o = {
      h1: H1(t.h1), l1: L1(t.l1),
      free: fitWidth(headline(S.fx, t.free, cen ? { x: 0, y: 0, size: C.free, center: true, w: W } : { x: C.x, y: 0, size: C.free }), COL),
      h2: H1(t.h2), chips: t.chips.map((c) => el(S.fx, 'div', 'chip', c)),
      h3: H1(t.h3), l3: L1(t.l3),
      h4: H1(t.h4), l4: L1(t.l4), h4b: H1(t.h4b), l5: L1(t.l5),
      h5: H1(t.h5), l6: L1(t.l6),
      oldPc: el(S.fx, 'div', 'eyebrow', `<i style="display:inline-block;width:14px;height:14px;background:var(--acc);margin-right:12px"></i>${t.oldPc}`),
      newPc: el(S.fx, 'div', 'eyebrow', `<i style="display:inline-block;width:14px;height:14px;background:var(--acc);margin-right:12px"></i>${t.newPc}`),
      wipe: el(S.fx, 'div', 'wipe', ''),
      kin: kinetic(S.fx, t.kin, W, H),
      claims: fitWidth(headline(S.fx, t.claims, { x: 0, y: 0, size: F.claims, center: true, w: W }), W - 240),
      coffee: coffeeNote(S.fx, t.coffee, F.coffee),
      end: endCard(S.fx, t.end, W, H, F.end),
    };
    // each lede sits under its headline
    for (const [h, ls] of [['h3', ['l3']], ['h4', ['l4']], ['h4b', ['l5']], ['h5', ['l6']]]) for (const l of ls) S.o[l].style.top = Y + S.o[h].offsetHeight + 44 + 'px';
    // "Free PC migration." big under the first headline, its line under it
    const yFree = Y + S.o.h1.offsetHeight + (cen ? 36 : 52);
    S.o.free.style.top = yFree + 'px';
    S.o.l1.style.top = yFree + S.o.free.offsetHeight + 18 + 'px';
    // chips of what moves: rows from left to right in the column
    // (9:16: each row centred)
    const x0 = cen ? C.x : 100, rows = [[]];
    let cx = x0, cy = Y + S.o.h2.offsetHeight + 44;
    for (const c of S.o.chips) {
      if (cx + c.offsetWidth > x0 + COL) { cx = x0; cy += c.offsetHeight + 14; rows.push([]); }
      Object.assign(c.style, { left: cx + 'px', top: cy + 'px' });
      rows[rows.length - 1].push(c);
      cx += c.offsetWidth + 14;
    }
    if (cen) for (const r of rows) {
      const w = r.reduce((s, c) => s + c.offsetWidth + 14, -14), dx = (W - w) / 2 - parseFloat(r[0].style.left);
      for (const c of r) c.style.left = parseFloat(c.style.left) + dx + 'px';
    }
    const b = (st, n, i) => S.box(st, n, i);
    const at = (r, fx = .4) => ({ x: r.x + Math.min(r.w * fx, 80), y: r.cy });
    // cursor path: {at (arrival), dur (travel), x, y}
    S.cur = [
      { at: 2.2, dur: 0, x: 900, y: 760 },
      { at: 3.1, dur: .75, ...at(b('welcome', 'BtnOld'), .35) },
      { at: 5.5, dur: 0, x: 700, y: 640 },
      { at: 6.45, dur: .8, x: b('scan-all', 'box', 1).cx, y: b('scan-all', 'box', 1).cy },
      { at: 8.35, dur: .9, ...at(b('scan', 'BtnExport'), .3) },
      { at: 11.5, dur: 0, x: 620, y: 560 },
      { at: 11.98, dur: .45, ...at(b('connect-3', 'BtnConnect'), .45) },
    ];
  },

  // Camera shots: each aims at the boxes of what matters at that moment (stage.js springs between them).
  omega: 7.5,
  snaps: [10.12, 14.1, 16.35, 18.5], // hard cuts: under the wipe, into the import, the test drive and the result
  shots(t, S) {
    const b = (st, n, i) => S.box(st, n, i), U = S.R.union;
    if (t < 1.4 || (F.calm && t < 18.5)) return { cam: { cx: 640, cy: 400, z: 1 } }; // calm: the whole window, no zoom, no pan
    if (t < 3.45) return { region: () => U(b('welcome', 'BtnOld'), b('welcome', 'BtnNew')), pad: 40, zmax: 1.6 };
    if (t < 5.0) return { region: () => U(b('scan-reading', 'ScanBar'), { x: 56, y: 100, w: 740, h: 330 }), pad: 30, zmax: 1.6 };
    if (t < 7.6) return { region: () => U(TITLE, b('scan-all', 'row', 0), b('scan-all', 'row', 3)), pad: 30, zmax: 2.0 };
    if (t < 8.75) return { region: () => U(b('scan', 'TotalBig'), b('scan', 'PairBox'), b('scan', 'BtnExport')), pad: 50, zmax: 2.0 };
    if (t < 10.12) return { region: () => U(b('share-open', 'LinkCode'), b('share-open', 'LinkBadge'), b('share-open', 'ShareWhere')), pad: 40, zmax: 2.0 };
    if (t < 12.22) return { region: () => U(TITLE, b('connect-0', 'CodeBox'), b('connect-0', 'BtnConnect')), pad: 30, zmax: 1.9 };
    if (t < 14.1) return { region: () => U(b('connect', 'ModeLan'), b('connect', 'ModeHint'), b('connect', 'SummaryText')), pad: 30, zmax: 1.9 };
    if (t < 14.9) return { region: () => U(b('import-42', 'HeroCard')), pad: 30, zmax: 2.0 };
    if (t < 16.35) return { region: () => U(b('import-42', 'HeroCard'), b('import-42', 'ActivePanel')), pad: 30, zmax: 2.0 };
    if (t < 18.5) return { region: () => U(TITLE, b('checkpoint', 'CheckApps')), pad: 30, zmax: 1.85 }; // the page title stays below the pinned title bar
    // the receipt is the proof: tight on its lines (numbers about 33 px); the right edge stays in the gap before the app headline
    if (F.center) return { cam: { cx: 250, cy: 270, z: 1.85 } }; // 9:16: the receipt lines, the view is shorter
    return { cam: { cx: 247, cy: 262, z: 2.59 } };
  },

  cursor(t, S) {
    const win = CURSOR_ON.find(([a, z]) => t > a && t < z);
    if (!win) return null;
    const keys = S.cur;
    let pos = keys[0];
    for (let i = 1; i < keys.length; i++) {
      const k = keys[i];
      if (t >= k.at) { pos = k; continue; }
      if (k.dur && t > k.at - k.dur) { const p = S.prog(t, k.at - k.dur, k.at); pos = { x: S.lerp(pos.x, k.x, p), y: S.lerp(pos.y, k.y, p) }; }
      break;
    }
    const c = CLICKS.find((c) => t >= c && t < c + .45);
    const fade = Math.min(S.prog(t, win[0], win[0] + .25), 1 - S.prog(t, win[1] - .25, win[1]));
    return { x: pos.x, y: pos.y, o: fade, press: c != null && t < c + .12, ring: c != null ? (t - c) / .45 : null };
  },

  frame(t, S) {
    const { prog, ease } = S, o = S.o;
    // beat 1: what it is
    setHl(o.h1, t, 0.15, 4.15, prog(t, .9, 1.4));
    setHl(o.free, t, 1.9, 4.15, prog(t, 2.2, 2.6));         // "free" is big and marked before 2.5 s
    show(o.l1, t, 2.4, 4.15);
    // beat 2: choose
    setHl(o.h2, t, 4.3, 8.9, prog(t, 4.8, 5.3));
    o.chips.forEach((c, i) => show(c, t, 4.8 + i * .1, 8.9, 16));
    // beat 3: pairing code; the Signal wipe switches from the old PC to the new one
    setHl(o.h3, t, 9.05, 13.95, prog(t, 9.6, 10.1));
    show(o.l3, t, 9.4, 13.95);
    const wi = prog(t, 9.72, 10.1, ease.in), wo = prog(t, 10.14, 10.55, ease.out);
    const sr = S.cam.sr;
    Object.assign(o.wipe.style, { left: sr.x + 'px', top: sr.y + 'px', width: sr.w + 'px', height: sr.h + 'px', bottom: 'auto', transformOrigin: F.center ? (t < 10.12 ? '50% 0' : '50% 100%') : (t < 10.12 ? '0 50%' : '100% 50%'), transform: `${F.center ? 'scaleY' : 'scaleX'}(${t < 10.12 ? wi : 1 - wo})`, opacity: t > 9.7 && t < 10.6 ? 1 : 0 });
    // which PC we look at
    // the PC tag sits on the seam: 16:9 left of the hairline, 9:16 just above it
    const lab = (e, a, b) => { show(e, t, a, b, 8); e.style.left = (F.label.right ? sr.x - 48 - e.offsetWidth : F.label.x) + 'px'; e.style.top = F.label.y + 'px'; };
    lab(o.oldPc, 3.5, 10.0);
    lab(o.newPc, 10.3, 20.1);
    // beat 4: moving
    setHl(o.h4, t, 14.1, 16.15, prog(t, 14.6, 15.1));
    show(o.l4, t, 14.4, 16.15);
    setHl(o.h4b, t, 16.4, 18.35, prog(t, 16.85, 17.3));     // the test drive: a feature of its own
    show(o.l5, t, 16.7, 18.35);
    // beat 5: done
    setHl(o.h5, t, 18.5, 20.2, prog(t, 18.95, 19.4));
    show(o.l6, t, 18.7, 20.2);
    // "Free.*" -> "*But please buy me a coffee. – Paul", with his photo, then the reasons
    o.kin.frame(t, [[20.5, 23.4]]);
    // one card, three claims 0.4 s apart, held until the end card; the marker on the last one
    const cl = o.claims, on = t > 23.39 && t < 26.3;
    cl.style.opacity = on ? 1 - prog(t, 25.95, 26.25) : 0;
    if (on) {
      cl.style.top = (H - cl.offsetHeight) / 2 + 'px';
      [...cl.querySelectorAll('.in')].forEach((s, j) => { const a = 23.45 + Math.min(j, 2) * .4; s.style.transform = `translateY(${(1 - prog(t, a, a + .45, ease.out)) * 110}%)`; });
      cl.style.setProperty('--mk', prog(t, 24.4, 24.85));
    }
    const cw = o.coffee.offsetWidth;
    Object.assign(o.coffee.style, { left: (W - cw) / 2 + 'px', top: H / 2 + 160 + 'px' });
    show(o.coffee, t, 20.9, 23.4, 14);                      // 2.5 s to read the footnote
    // end card
    o.end.frame(t, 26.0);
  },

  // UI sounds (mix.mjs). Typing: one key per character while the code is typed.
  sfx() {
    const keys = (at, end, n) => Array.from({ length: n }, (_, i) => ({ at: at + ((i + .5) / n) * (end - at), s: 'key' + (i % 3) }));
    return [
      ...TYPING.flatMap(([a, b, n]) => keys(a, b, n)),
      ...CLICKS.map((at) => ({ at, s: 'click' })),
      { at: 9.72, s: 'whoosh' }, { at: 12.25, s: 'chime' }, { at: 18.55, s: 'chime' }, { at: 20.5, s: 'thump' }, { at: 26.0, s: 'chime2' },
    ];
  },
};
}

export default makeCut(FORMATS.land);
