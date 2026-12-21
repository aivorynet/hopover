// Texts and overlay builders shared by all cuts. No DOM access at the top level: mix.mjs imports the cuts in Node.
// Texts come from store/listing.md (screenshot captions, short description, features); nothing new is claimed.
// "Windows 10 and 11" only in the download line of the end card.

// The "h" of the wordmark (LogoH in app/Theme.xaml) + "opover" in Hop Display, as in the app's title bar.
export const LOGO_H = '<svg viewBox="8 0 84 100" aria-hidden="true"><rect x="10" y="8" width="24" height="84" fill="#111213"/><path d="M41,51 H63 A16,16 0 0 1 79,67 V84" fill="none" stroke="#ff5a1f" stroke-width="22"/></svg>';

// [word] = Signal marker. \n = line break. * = footnote star.
export const T = {
  en: {
    h1: 'Move to\nyour\n[new PC.]', l0: 'Hopover moves your PC\nto a new one. All of it.', free: '[Free] PC\nmigration.', l1: 'Over your own network.',
    h2: '[Choose]\nwhat\nmoves.', chips: ['Apps', 'Settings', 'Files', 'WSL', 'SSH keys'],
    h3: 'One\npairing\n[code.]', l3: 'Links both PCs, encrypted.\nNo cloud in between.',
    h4: '[Moving.]', l4: 'Files, apps and WSL\nmove side by side.', l5: 'Test drive your apps\nduring the move.',
    h5: '[Arrived.]', l6: 'Everything made it.',
    oldPc: 'Old PC', newPc: 'New PC',
    kin: ['[Free.]*', 'No cloud in between.\nNo account.', 'Keep working\non the old PC.'],
    coffee: '*But please buy me a coffee. – Paul',
    end: { name: 'by AIVory', tag: 'Free* PC migration.', feat: 'Apps · Settings · Files · WSL · SSH keys', coffee: '*But please buy me a coffee.', cta: 'Get it free', where: 'Microsoft Store · Windows 10 and 11' },
    title: 'Hopover: move to your new PC. All of it.',
  },
  de: {
    h1: 'Umzug\nauf den\n[neuen PC.]', l0: 'Hopover bringt deinen PC\nauf einen neuen. Und zwar alles.', free: '[Kostenloser]\nPC-Umzug.', l1: 'Über dein eigenes Netzwerk.',
    h2: '[Wähle],\nwas\numzieht.', chips: ['Apps', 'Einstellungen', 'Dateien', 'WSL', 'SSH-Keys'],
    h3: 'Ein\n[Code.]', l3: 'Direkt von PC zu PC,\nverschlüsselt. Keine\nCloud dazwischen.',
    h4: '[Umzug]\n[läuft.]', l4: 'Dateien, Apps und WSL\nziehen parallel um.', l5: 'Teste deine Apps schon\nwährend des Umzugs.',
    h5: '[Angekommen.]', l6: 'Alles ist angekommen.',
    oldPc: 'Alter PC', newPc: 'Neuer PC',
    kin: ['[Kostenlos.]*', 'Keine Cloud dazwischen.\nKein Konto.', 'Am alten PC\nweiterarbeiten.'],
    coffee: '*Aber spendier mir bitte einen Kaffee. – Paul',
    end: { name: 'by AIVory', tag: 'Kostenloser* PC-Umzug.', feat: 'Apps · Einstellungen · Dateien · WSL · SSH-Keys', coffee: '*Aber spendier mir bitte einen Kaffee.', cta: 'Kostenlos laden', where: 'Microsoft Store · Windows 10 und 11' },
    title: 'Hopover: Umzug auf den neuen PC. Und zwar alles.',
  },
};

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const out3 = (x) => 1 - Math.pow(1 - x, 3);
const pr = (t, a, b) => out3(clamp((t - a) / (b - a)));
const marks = (s) => s.replace(/\[([^\]]+)\]/g, '<span class="mk">$1</span>').replace(/\*/g, '<span style="font:.8em/0 var(--semi);vertical-align:.18em;margin-left:.02em">*</span>');

export function el(parent, tag, cls, html) {
  const e = document.createElement(tag);
  e.className = cls; e.innerHTML = html; e.style.opacity = 0;
  parent.append(e);
  return e;
}

/** Big title; each line slides up out of a mask. */
export function headline(fx, text, { x, y, size, center = false, w }) {
  const lines = text.split('\n').map((l) => `<span style="display:block;overflow:hidden;padding:.06em .1em .02em;margin:0 -.1em"><span class="in" style="display:inline-block">${marks(l)}</span></span>`).join('');
  const e = el(fx, 'div', 'hl', lines);
  Object.assign(e.style, { left: x + 'px', top: y + 'px', fontSize: size + 'px', textAlign: center ? 'center' : 'left', width: w ? w + 'px' : 'auto' });
  return e;
}
/** Shrinks a headline until it is at most maxW px wide (long German words). */
export function fitWidth(e, maxW, min = 40) {
  let size = parseFloat(e.style.fontSize);
  const prev = e.style.opacity; e.style.opacity = 0;
  // the widest line (a centred headline has a fixed box width, so measure its lines)
  const wide = () => Math.max(0, ...[...e.querySelectorAll('.in')].map((s) => s.offsetWidth)) || e.scrollWidth;
  while (wide() > maxW && size > min) { size -= 2; e.style.fontSize = size + 'px'; }
  e.style.opacity = prev;
  return e;
}
/** Shows a headline in [a, b]; mk = marker progress 0..1. */
export function setHl(e, t, a, b, mk = 0) {
  if (t < a - .01 || t > b + .35) { e.style.opacity = 0; return; }
  const outp = pr(t, b, b + .3);
  e.style.opacity = 1 - outp;
  e.style.transform = `translateY(${-24 * outp}px)`;
  [...e.querySelectorAll('.in')].forEach((s, i) => { s.style.transform = `translateY(${(1 - pr(t, a + i * .09, a + i * .09 + .45)) * 110}%)`; });
  e.style.setProperty('--mk', mk);
}

export function lede(fx, text, { x, y, size, w, center = false }) {
  const e = el(fx, 'div', 'lede', marks(text).replace(/\n/g, '<br>'));
  Object.assign(e.style, { left: x + 'px', top: y + 'px', fontSize: size + 'px', width: w + 'px', textAlign: center ? 'center' : 'left' });
  return e;
}
/** Shrinks a lede until it fits maxW (no automatic line breaks: the texts set them). */
export function fitLede(e, maxW, min = 24) {
  e.style.whiteSpace = 'nowrap';
  let size = parseFloat(e.style.fontSize);
  e.style.width = 'auto';
  while (e.offsetWidth > maxW && size > min) { size -= 1; e.style.fontSize = size + 'px'; }
  return e;
}
export function show(e, t, a, b, dy = 18) {
  const p = pr(t, a, a + .4) * (1 - pr(t, b - .25, b));
  e.style.opacity = p;
  e.style.transform = `translateY(${(1 - pr(t, a, a + .4)) * dy}px)`;
}

/** Lines in the middle of the frame, one at a time, each pushes the last one up. */
export function kinetic(fx, lines, W, H, sizes = [220, 116, 116]) {
  const els = lines.map((l, i) => fitWidth(headline(fx, l, { x: 0, y: 0, size: sizes[i], center: true, w: W }), W - 240));
  return {
    frame(t, spans) {
      els.forEach((e, i) => {
        const [a, b] = spans[i];
        if (t < a - .01 || t > b + .5) { e.style.opacity = 0; return; }
        const h = e.offsetHeight;
        const pin = pr(t, a, a + .5), pout = pr(t, b - .05, b + .4);
        e.style.top = (H / 2 - h / 2 + (1 - pin) * 70 - pout * 90) + 'px';
        e.style.opacity = Math.min(1, pin * 1.6) * (1 - pout);
        [...e.querySelectorAll('.in')].forEach((s, j) => { s.style.transform = `translateY(${(1 - pr(t, a + j * .1, a + j * .1 + .5)) * 110}%)`; });
        e.style.setProperty('--mk', pr(t, a + .35, a + .8));
      });
    },
  };
}

/** Paul feeding the squirrel (coffee/paul-and-squirrel.jpg), as a small tilted card. d = width in px. */
export function face(d) {
  const e = document.createElement('div');
  Object.assign(e.style, { width: d + 'px', height: Math.round(d * 1.25) + 'px', flex: 'none', border: '2px solid var(--ink)', boxShadow: '0 6px 16px rgba(17,18,19,.18)',
    transform: 'rotate(-3deg)', background: 'url(/trailer/coffee/paul-and-squirrel.jpg) 62% center / cover no-repeat' });
  return e;
}
/** Photo + footnote text in one row. */
export function coffeeNote(fx, text, { d = 96, size = 30 } = {}) {
  const e = el(fx, 'div', 'coffee', '');
  Object.assign(e.style, { position: 'absolute', display: 'flex', alignItems: 'center', gap: Math.round(d * .22) + 'px', font: `${size}px/1.2 var(--text)`, color: 'var(--ink)', whiteSpace: 'nowrap' });
  e.append(face(d));
  const t = document.createElement('span'); t.textContent = text; e.append(t);
  return e;
}

/** The wordmark: h = height of the "h" in px. */
export function wordmark(fx, h) {
  const e = el(fx, 'div', 'logo', `${LOGO_H}<span>opover</span>`);
  Object.assign(e.style, { position: 'absolute', height: h + 'px' });
  e.querySelector('span').style.fontSize = Math.round(h * 23 / 21) + 'px';
  e.querySelector('span').style.marginBottom = Math.round(h * 1 / 21) + 'px';
  return e;
}

/** Wordmark, name, line, call to action, feature line, download line, coffee footnote (sizes as the JAI end card). */
export function endCard(fx, txt, W, H, { scale = 1, top = H / 2 - 330 } = {}) {
  const s = scale;
  const logo = wordmark(fx, 104 * s);
  const name = el(fx, 'div', 'small', txt.name);
  Object.assign(name.style, { left: 0, width: W + 'px', textAlign: 'center', top: top + 132 * s + 'px', fontSize: 30 * s + 'px', color: 'var(--ink)', letterSpacing: '.02em' });
  const tag = headline(fx, `[${txt.tag}]`, { x: 0, y: top + 196 * s, size: 72 * s, center: true, w: W });
  const cta = el(fx, 'div', 'cta', `<span>${txt.cta}</span><i>&#8594;</i>`);
  Object.assign(cta.style, { left: '50%', top: top + 330 * s + 'px', height: 132 * s + 'px', fontSize: 58 * s + 'px' });
  cta.querySelector('i').style.width = 132 * s + 'px';
  const feat = el(fx, 'div', 'small', txt.feat);
  Object.assign(feat.style, { left: 0, width: W + 'px', textAlign: 'center', top: top + 494 * s + 'px', font: `${24 * s}px/1 var(--mono)`, color: 'var(--ink)' });
  const where = el(fx, 'div', 'small', txt.where);
  Object.assign(where.style, { left: 0, width: W + 'px', textAlign: 'center', top: top + 546 * s + 'px', fontSize: 28 * s + 'px' });
  const cof = txt.coffee ? coffeeNote(fx, txt.coffee, { d: 56 * s, size: 22 * s }) : null;
  return {
    frame(t, a) {
      const on = t >= a - .01;
      const fade = (e, d, dy = 14) => { const p = on ? pr(t, a + d, a + d + .45) : 0; e.style.opacity = p; e.style.transform = (e === cta ? 'translateX(-50%) ' : '') + `translateY(${(1 - p) * dy}px)`; };
      if (!logo.dataset.w) logo.dataset.w = logo.offsetWidth;
      logo.style.left = (W - Number(logo.dataset.w)) / 2 + 'px'; logo.style.top = top + 'px';
      fade(logo, 0, 24); fade(name, .15); fade(cta, .55); fade(feat, .65); fade(where, .7);
      if (cof) { if (!cof.dataset.w) { cof.dataset.w = cof.offsetWidth; } cof.style.left = (W - Number(cof.dataset.w)) / 2 + 'px'; cof.style.top = top + 600 * s + 'px'; const p = on ? pr(t, a + .85, a + 1.3) : 0; cof.style.opacity = p; }
      setHl(tag, t, a + .3, 99, pr(t, a + .8, a + 1.3));
      if (!on) tag.style.opacity = 0;
    },
  };
}
