// Master trailer, 16:9, 30 s (Microsoft Store, YouTube, website). Storyboard: README.md.
// The screens are the real app states from shots.ps1 (out/shots); boxes are app px of the 1280x800 window.
import { T, el, headline, setHl, lede, show, kinetic, endCard, fitWidth, fitLede, coffeeNote } from './common.js';

const W = 1920, H = 1080;
const SCREEN = { x: 752, y: 196, w: 1088, h: 680 };

// [time, state, fade]: the state fades in over the one before it
const SCREENS = [
  [0, 'welcome'], [3.45, 'scan-reading', .25], [5.0, 'scan-all', .3], [6.68, 'scan', .1], [8.75, 'share-open', .25],
  [10.12, 'connect-0', .02], [10.75, 'connect-1', .04], [11.15, 'connect-2', .04], [11.55, 'connect-3', .04], [12.22, 'connect', .18],
  [14.1, 'import-8', .25], [14.75, 'import-23', .15], [15.4, 'import-42', .15], [16.05, 'import-61', .15], [16.7, 'import-78', .15],
  [17.45, 'checkpoint', .15], [19.7, 'done', .3],
];
const CLICKS = [3.25, 6.58, 8.5, 12.1];
const TYPING = [[10.42, 10.74, 7], [10.82, 11.14, 6], [11.22, 11.54, 5]]; // "3-alpha", "-bravo", "-cafe"
const CURSOR_ON = [[2.2, 3.7], [5.5, 8.85], [11.5, 12.75]];

export default {
  duration: 30,
  fps: 30,
  screens: () => SCREENS,
  layout: () => ({
    w: W, h: H, screen: SCREEN,
    // Store: key info in the middle 70 % (top and bottom may be cropped)
    safe: [[0, 0, W, H * .15], [0, H * .85, W, H * .15]],
    screenAt(t, S) {
      const { prog, ease, lerp } = S;
      const pin = prog(t, 0, .9, ease.out);               // rises in
      const pout = prog(t, 20.9, 21.6, ease.in);           // leaves down
      return { ...SCREEN, y: lerp(SCREEN.y + 90, SCREEN.y, pin) + pout * 900, o: Math.min(1, .2 + pin) * (1 - prog(t, 21.3, 21.6)) };
    },
  }),

  build(lang, S) {
    const t = T[lang];
    const COL = 620; // the text column left of the screen
    const H1 = (txt) => fitWidth(headline(S.fx, txt, { x: 92, y: 270, size: 84 }), COL);
    const L1 = (txt) => fitLede(lede(S.fx, txt, { x: 100, y: 0, size: 38, w: COL }), COL);
    S.o = {
      h1: H1(t.h1), l0: L1(t.l0), l1: L1(t.l1),
      h2: H1(t.h2), l2: L1(t.l2),
      h3: H1(t.h3), l3: L1(t.l3),
      h4: H1(t.h4), l4: L1(t.l4), l5: L1(t.l5),
      h5: H1(t.h5), l6: L1(t.l6),
      oldPc: el(S.fx, 'div', 'eyebrow', `<i style="display:inline-block;width:14px;height:14px;background:var(--acc);margin-right:12px"></i>${t.oldPc}`),
      newPc: el(S.fx, 'div', 'eyebrow', `<i style="display:inline-block;width:14px;height:14px;background:var(--acc);margin-right:12px"></i>${t.newPc}`),
      wipe: el(S.fx, 'div', 'wipe', ''),
      kin: kinetic(S.fx, t.kin, W, H),
      coffee: coffeeNote(S.fx, t.coffee, { d: 168, size: 38 }),
      end: endCard(S.fx, t.end, W, H),
    };
    // each lede sits under its headline
    for (const [h, ls] of [['h1', ['l0', 'l1']], ['h2', ['l2']], ['h3', ['l3']], ['h4', ['l4', 'l5']], ['h5', ['l6']]]) for (const l of ls) S.o[l].style.top = 270 + S.o[h].offsetHeight + 44 + 'px';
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
  shots(t, S) {
    const b = (st, n, i) => S.box(st, n, i), U = S.R.union;
    if (t < 1.4) return { cam: { cx: 640, cy: 400, z: 1 } };
    if (t < 3.45) return { region: () => U(b('welcome', 'BtnOld'), b('welcome', 'BtnNew')), pad: 40, zmax: 1.6 };
    if (t < 5.0) return { region: () => U(b('scan-reading', 'ScanBar'), { x: 56, y: 100, w: 740, h: 330 }), pad: 30, zmax: 1.6 };
    if (t < 7.6) return { region: () => U(b('scan-all', 'ScanText'), b('scan-all', 'row', 0), b('scan-all', 'row', 3)), pad: 30, zmax: 2.0 };
    if (t < 8.75) return { region: () => U(b('scan', 'TotalBig'), b('scan', 'PairBox'), b('scan', 'BtnExport')), pad: 50, zmax: 2.0 };
    if (t < 10.12) return { region: () => U(b('share-open', 'LinkCode'), b('share-open', 'LinkBadge'), b('share-open', 'ShareWhere')), pad: 40, zmax: 2.0 };
    if (t < 12.22) return { region: () => U(b('connect-0', 'CodeBox'), b('connect-0', 'BtnConnect'), { x: 56, y: 100, w: 700, h: 60 }), pad: 30, zmax: 1.9 };
    if (t < 13.0) return { region: () => U(b('connect', 'CodeBox'), b('connect', 'ConnectBadge'), b('connect', 'ConnectText')), pad: 40, zmax: 1.9 };
    if (t < 14.1) return { region: () => U(b('connect', 'SummaryTitle'), b('connect', 'SummaryText'), b('connect', 'ConnectText')), pad: 50, zmax: 1.9 };
    if (t < 15.9) return { region: () => U(b('import-42', 'HeroCard')), pad: 30, zmax: 2.0 };
    if (t < 17.45) return { region: () => U(b('import-42', 'HeroCard'), b('import-42', 'ActivePanel')), pad: 30, zmax: 2.0 };
    if (t < 19.7) return { region: () => U(b('checkpoint', 'CheckApps')), pad: 30, zmax: 1.85 };
    return { region: () => U(b('done', 'Receipt'), b('done', 'DoneBig')), pad: 30, zmax: 1.8 };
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
    show(o.l0, t, 0.3, 2.45);
    show(o.l1, t, 2.55, 4.15);
    // beat 2: choose
    setHl(o.h2, t, 4.3, 8.9, prog(t, 4.8, 5.3));
    show(o.l2, t, 4.6, 8.9);
    // beat 3: pairing code; the Signal wipe switches from the old PC to the new one
    setHl(o.h3, t, 9.05, 13.95, prog(t, 9.6, 10.1));
    show(o.l3, t, 9.4, 13.95);
    const wi = prog(t, 9.72, 10.1, ease.in), wo = prog(t, 10.14, 10.55, ease.out);
    const sr = S.cam.sr;
    Object.assign(o.wipe.style, { left: sr.x + 'px', top: sr.y + 'px', width: sr.w + 'px', height: sr.h + 'px', bottom: 'auto', transformOrigin: t < 10.12 ? '0 50%' : '100% 50%', transform: `scaleX(${t < 10.12 ? wi : 1 - wo})`, opacity: t > 9.7 && t < 10.6 ? 1 : 0 });
    // which PC we look at
    const lab = (e, a, b) => { show(e, t, a, b, 8); e.style.left = sr.x + 'px'; e.style.top = sr.y - 46 + 'px'; };
    lab(o.oldPc, 3.5, 10.0);
    lab(o.newPc, 10.3, 21.2);
    // beat 4: moving
    setHl(o.h4, t, 14.1, 19.55, prog(t, 14.6, 15.1));
    show(o.l4, t, 14.4, 17.3);
    show(o.l5, t, 17.45, 19.55);
    // beat 5: done
    setHl(o.h5, t, 19.7, 21.0, prog(t, 20.15, 20.6));
    show(o.l6, t, 19.95, 21.0);
    // "Free.*" -> "*But please buy me a coffee. – Paul", with his photo, then the reasons
    o.kin.frame(t, [[21.65, 23.65], [23.65, 24.85], [24.85, 26.0]]);
    const cw = o.coffee.offsetWidth;
    Object.assign(o.coffee.style, { left: (W - cw) / 2 + 'px', top: H / 2 + 160 + 'px' });
    show(o.coffee, t, 22.25, 23.65, 14);
    // end card
    o.end.frame(t, 26.0);
  },

  // UI sounds (mix.mjs). Typing: one key per character while the code is typed.
  sfx() {
    const keys = (at, end, n) => Array.from({ length: n }, (_, i) => ({ at: at + ((i + .5) / n) * (end - at), s: 'key' + (i % 3) }));
    return [
      ...TYPING.flatMap(([a, b, n]) => keys(a, b, n)),
      ...CLICKS.map((at) => ({ at, s: 'click' })),
      { at: 9.72, s: 'whoosh' }, { at: 12.25, s: 'chime' }, { at: 19.75, s: 'chime' }, { at: 21.65, s: 'thump' }, { at: 26.0, s: 'chime2' },
    ];
  },
};
