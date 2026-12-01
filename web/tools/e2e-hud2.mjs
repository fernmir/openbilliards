// Copyright (c) Meta Platforms, Inc. and affiliates.

// e2e-hud2.mjs — the table screen under the ob-hud2 boot flag (main.js,
// ?obhud=2): its scale steps and its score bar. Eight roots of the table
// screen scale by viewport height: 1 below 1440 CSS px, 4/3 from 1440, 2 from
// 2160 (hud.js, the ob-hud2-scale style); the eighth is the score bar
// (scorebar.js, #hud2-bar), which only this flag loads. Without the flag, and
// under the open hall, every root stays at 1.
//
//   1) steps: a ?obhud=2 boot read at 1920x1080, 2560x1439, 2560x1440,
//      3840x2159 and 3840x2160 has zoom 1, 1, 4/3, 4/3 and 2 on every root
//      (so a rule at another height fails); a boot without the flag has
//      zoom 1 on every root at 2560x1440 and 3840x2160
//   2) census: every visible fixed or absolute box under <body> that holds
//      text or a control carries its step's zoom, so a root the rule misses
//      fails by name; the census must see the four roots an idle boot shows
//      (#ob-toolbar, #hud, #help, #aimw)
//   3) geometry, in 7 locales at 2560x1440 and in de and ja at 3840x2160:
//      the four idle roots have boxes; every visible root inside the
//      viewport; no two roots overlapping unless they also overlap without
//      the flag in the same locale and viewport (the score bar has no such
//      baseline: it overlaps nothing); no control label truncated, and the
//      label walk must reach at least one of the toolbar's items and #shoot,
//      #replay and #rerack
//   4) portal: the table screen's one open-able portal, the cue select's kit
//      listbox (mounted under <body>), takes its trigger's step at
//      2560x1440, as the trigger does, and sits on the trigger's column,
//      below it or flipped above it
//   5) scope, on a boot with the shell built (obshell=1): with the hall open
//      every root is at 1, like the hall (the shell hides all of them but
//      #hud-hint there, and the score bar hides itself), and back at the
//      table the step returns; there the toolbar with its hall pill takes
//      check 3 at 2560x1440 in 7 locales and at 3840x2160 in de and ja, with
//      no overlap allowed, and the label walk must also reach the hall pill
//      (#ob-shell-open); and there the score bar, seen, hides under the live
//      replay player's class on <html> (ob-pb-live) and shows again once the
//      class is gone. This suite does not open the player: it sets the class
//      itself, so the read is of the bar's own stand-down, not of the player
//   6) turn: wherever two players take turns, the bar is seen (not off, its
//      computed visibility visible) with exactly its two plates, which name
//      the two players, and only the seat to shoot is lit, with its status:
//      at the 9-ball break player 1 to shoot (the kitchen placement is not
//      ball in hand); after a foul player 2 with ball in hand; after a legal
//      pot player 2 to shoot; while the rack is won no seat; in 10-ball the
//      game's seat to shoot; at the 9-ball and the 10-ball break the slot
//      names the discipline in the active locale; in the sandbox the bar is
//      seen with no plate shown
//   7) tracker: for 9-ball and 10-ball the bar draws the balls 1..n, each
//      pocketed ball (as the game holds it) drawn pocketed, and exactly the
//      ball on (the ruleset projection's lowest) ringed, on a bar seen with
//      its two plates as in check 6; in the sandbox, which projects no ball
//      on, none, on a bar seen with no plate shown
//   8) fit: where the bar shows (1920x1080, 2560x1440 and 3840x2160, the
//      locales of check 3, and the shell boot's toolbar) it is centred, 30 px
//      x its zoom from the top, inside the viewport and 8 px x its zoom clear
//      of #ob-toolbar and #hud, the side panel's title and #rack are hidden,
//      and no label runs out of a plate or the slot; at 1100x720, where it
//      cannot fit, it is hidden and the side panel keeps its title and #rack;
//      a boot without the flag has neither the bar nor its sheet
//   9) lines: at 2560x1440, with the cue list open (check 4 opens it), the
//      kit's two 1.5 px lines, the chevron on the trigger and the check on
//      the selected option, each draw 2 px, solid. Chrome rounds a line width
//      times the zoom down to whole px (at least one) and reports that over
//      the zoom, so a line drawn 2 px reads 1.5 px and one drawn 1 px reads
//      0.75 px. A part whose zoom is not the step's is left to checks 1 and 4
//
// Every boot here is a scripted one: launchChrome stamps the harness's tool
// flag (obtool=1), so checks 1 to 4 and 6 to 9 run without the shell and the
// toolbar has no hall pill; check 5's boot opts the shell in (obshell=1),
// which builds the hall pill, and check 8 runs there too.
//
// Limits: no arm reaches check 8's own centring, top and clearance
// arithmetic. The bar-overlap arm is caught first by the bar's own off class
// (scorebar.js's fit), so that arithmetic has read only green; and the live
// replay player is read through its class alone (check 5).
//
//   node web/tools/e2e-hud2.mjs [--out <dir>]   (needs Chrome + node >= 22;
//     --out writes the flag-on stills at 1920x1080 and 2560x1440 and, at
//     2560x1440, with the cue list open; the flag-off still at 2560x1440;
//     and the flag-on stills after the foul and in 10-ball at 2560x1440)
//   node web/tools/e2e-hud2.mjs --arm <name>    a planted red, injected into
//     the page after its boot; the run must fail exactly its own checks:
//       no-step      the scale style removed            -> steps, census, portal
//       missed-root  a fixed text box the rule misses   -> census
//       overlap      #hud moved onto the toolbar        -> geometry
//       portal       the listbox held at zoom 1         -> portal
//       hall-zoom    the step kept under the open hall  -> scope
//       step-under   the 4/3 step written 1.333333      -> lines
//       bar-turn     the first plate held lit           -> turn
//       bar-ring     the ball on drawn without its ring -> tracker
//       bar-overlap  the bar held at the top right, off but shown
//                                            -> fit, geometry, tracker, turn
//   --arm or --out with no value or an empty one, either given twice, or any
//   other argument, is an error.
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
import { launchChrome, sleep, spawnStaticServer, stopStaticServer } from './cdp.mjs';
import { flipLocale } from './lib/locale-settle.mjs';

const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// GH-316 port hygiene: env-overridable like every other suite (the browsers
// take CDP_PORT, +1 and +2)
const PORT = Number(process.env.OB_E2E_PORT ?? 8219);
const CDP_PORT = Number(process.env.OB_E2E_CDP_PORT ?? 23140);
// declared so run-gate sizes the band claim and the band lint reads the whole
// derived range (GH-410 law, one bare line): one static server, three browsers
export const PORT_INVENTORY = { http: 1, cdp: 3 };

const argv = process.argv.slice(2);
const ARMS = ['no-step', 'missed-root', 'overlap', 'portal', 'hall-zoom', 'step-under', 'bar-turn', 'bar-ring', 'bar-overlap'];
const usage = (msg) => {
  console.error(`e2e-hud2: ${msg} (usage: [--out <dir>] | --arm <${ARMS.join('|')}>)`);
  process.exit(2);
};
const VALUED = new Set(['--arm', '--out']);
const given = new Set();
for (let i = 0; i < argv.length; i++) {
  if (!VALUED.has(argv[i])) usage(`unknown argument ${JSON.stringify(argv[i])}`);
  if (given.has(argv[i])) usage(`${argv[i]} is given twice`);
  given.add(argv[i]);
  if (!argv[i + 1] || argv[i + 1].startsWith('--')) usage(`${argv[i]} needs a value`);
  i++;
}
const opt = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : null; };
const ARM = opt('--arm');
const OUT = opt('--out');
if (ARM !== null && !ARMS.includes(ARM)) usage(`unknown arm ${JSON.stringify(ARM)}`);

// the seven roots the ob-hud2-scale rule in hud.js names without the score bar,
// and with it (the bar exists only on a ?obhud=2 boot)
const ROOTS_OFF = ['hud', 'aimw', 'banner', 'ob-toolbar', 'help', 'hud-hint', 'hud-decision'];
const ROOTS = [...ROOTS_OFF, 'hud2-bar'];
// the roots an idle boot shows: the census and the boxes must see each of them
const IDLE = ['ob-toolbar', 'hud', 'help', 'aimw'];
// the controls the label walk must reach, besides the toolbar's items
const WALKED = ['shoot', 'replay', 'rerack'];
const STEPS = [
  { width: 1920, height: 1080, zoom: 1 },
  { width: 2560, height: 1440, zoom: 4 / 3 },
  { width: 3840, height: 2160, zoom: 2 },
];
// one CSS px under each threshold, read before the step itself
const EDGES = [
  { width: 2560, height: 1439, zoom: 1 },
  { width: 3840, height: 2159, zoom: 4 / 3 },
];
// a viewport where the score bar cannot clear the side panel
const NARROW = { width: 1100, height: 720 };
const LOCALES = ['en', 'de', 'es', 'fr', 'ja', 'ko', 'zh-CN'];
const LOCALES_2160 = ['de', 'ja'];
const ZOOM_TOL = 0.002;
// the width of the kit's select chevron and selected option's check (ui/kit.css)
const KIT_LINE = 1.5;

const failed = new Set();
const fail = (check, msg) => {
  failed.add(check);
  console.error(`E2E-HUD2 FAIL: [${check}] ${msg}`);
  process.exitCode = 1;
};

// every root's computed zoom (null: the root does not exist)
const zoomsOf = (roots) => `(() => Object.fromEntries(${JSON.stringify(roots)}.map((id) => {
  const el = document.getElementById(id);
  return [id, el ? Number(getComputedStyle(el).zoom) : null];
})))()`;

// the visible overlay chrome under <body>: fixed or absolute boxes that meet
// the viewport and hold text or a control (a bare decorative layer is not chrome)
const CENSUS = `(() => {
  const vw = innerWidth, vh = innerHeight, out = [];
  for (const el of document.body.children) {
    if (el.matches('canvas, script, style, link, template, dialog, #err, #ob-boot')) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
    if (cs.position !== 'fixed' && cs.position !== 'absolute') continue;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || r.right <= 0 || r.bottom <= 0 || r.left >= vw || r.top >= vh) continue;
    if (!el.textContent.trim() && !el.querySelector('button, input, select, canvas, [role="button"]')) continue;
    const name = el.id ? '#' + el.id
      : el.tagName.toLowerCase() + (String(el.className).trim() ? '.' + String(el.className).trim().split(/\\s+/).join('.') : '');
    out.push({ name, zoom: Number(cs.zoom) });
  }
  return out;
})()`;

// the visible roots' boxes in viewport px, and the viewport
const rectsOf = (roots) => `(() => ({ vp: { w: innerWidth, h: innerHeight },
  rects: Object.fromEntries(${JSON.stringify(roots)}.map((id) => {
    const el = document.getElementById(id);
    if (!el) return [id, null];
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return [id, null];
    const r = el.getBoundingClientRect();
    return [id, r.width >= 1 && r.height >= 1 ? { l: r.left, t: r.top, r: r.right, b: r.bottom } : null];
  })) }))()`;

// control labels never truncate (the e2e-ui TRUNC_WALKER predicate, over the
// roots' controls); also what the walk reached, so it cannot pass on nothing
const TRUNC = `(() => {
  const bad = [], seen = new Set();
  let toolbar = 0;
  for (const el of document.querySelectorAll(
      '#ob-toolbar > *, #hud button, #hud label, #aimw button, #aimw label')) {
    if (!el.offsetParent && el.getClientRects().length === 0) continue;
    if (el.parentElement?.id === 'ob-toolbar') toolbar += 1;
    if (el.id) seen.add(el.id);
    if (el.scrollWidth > el.clientWidth + 1) bad.push(el.id || el.textContent.trim().slice(0, 24));
  }
  return { bad: [...new Set(bad)], seen: [...seen], toolbar };
})()`;

// the cue select's kit trigger and its listbox (select.js: ob-select-list-<select id>)
const CUE = `const sel = document.getElementById('cue-select');
  const btn = sel?.parentElement?.querySelector('.ob-select');
  const listEl = () => document.getElementById('ob-select-list-cue-select');
  const isOpen = () => !!listEl()?.getClientRects().length;`;

// open the listbox; after its entrance settles, both boxes in viewport px and both zooms
const PORTAL_OPEN = `(async () => {
  ${CUE}
  if (!btn || !btn.getClientRects().length) return { err: 'no visible kit cue select on the table screen' };
  if (!isOpen()) btn.click();
  for (let i = 0; i < 25 && !isOpen(); i++) await new Promise((r) => setTimeout(r, 80));
  if (!isOpen()) return { err: 'the cue select did not open' };
  await new Promise((r) => setTimeout(r, 500));
  const list = listEl(), t = btn.getBoundingClientRect(), l = list.getBoundingClientRect();
  return { trig: { l: t.left, t: t.top, r: t.right, b: t.bottom, zoom: btn.currentCSSZoom ?? null },
    list: { l: l.left, t: l.top, r: l.right, b: l.bottom, zoom: list.currentCSSZoom ?? null } };
})()`;

// close it: Escape on the trigger, then a second press of the trigger if it is still open
const PORTAL_CLOSE = `(async () => {
  ${CUE}
  if (isOpen()) btn?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  for (let i = 0; i < 12 && isOpen(); i++) await new Promise((r) => setTimeout(r, 80));
  if (isOpen()) btn?.click();
  for (let i = 0; i < 12 && isOpen(); i++) await new Promise((r) => setTimeout(r, 80));
  return !isOpen();
})()`;

// the open cue select's two kit lines, each with the zoom it takes: the
// chevron on the trigger, and the check, its selected option's ::after (the
// option's zoom); per part its right and bottom border, style and width
const LINES = `(() => {
  ${CUE}
  const part = (el, pseudo) => {
    if (!el) return null;
    const cs = getComputedStyle(el, pseudo);
    return { zoom: el.currentCSSZoom ?? null, right: cs.borderRightStyle, bottom: cs.borderBottomStyle,
      rightW: parseFloat(cs.borderRightWidth), bottomW: parseFloat(cs.borderBottomWidth) };
  };
  return { chevron: part(btn?.querySelector('.ob-select__chevron'), null),
    check: part(listEl()?.querySelector('.ob-option[aria-selected="true"]'), '::after') };
})()`;

// the score bar as drawn (seen: not off, displayed, computed visible and not
// transparent), and in the same eval what the game holds: its state, the seat
// to shoot, the ball on (the projection's lowest) and the pocketed balls. A
// ball's ring is a solid outline of any positive width: Chrome rounds a line
// width times the zoom down to whole px (at least one) and reports that over
// the zoom, so under the 4/3 step one px reads as 0.75 px; a ball without
// its ring has no outline (style none, width 0)
const BAR = `(() => {
  const bar = document.getElementById('hud2-bar');
  if (!bar) return null;
  const vis = (el) => (el ? getComputedStyle(el).visibility : null);
  const cs = getComputedStyle(bar);
  const look = { off: bar.classList.contains('off'), display: cs.display, visibility: cs.visibility,
    opacity: cs.opacity };
  const plates = [...bar.querySelectorAll('.hud2-plate')].map((p) => {
    const row = p.querySelector('.hud2-turn');
    return { seat: Number(p.dataset.seat), on: p.classList.contains('on'),
      shown: getComputedStyle(p).display !== 'none',
      name: p.querySelector('.hud2-name')?.textContent ?? '',
      status: p.querySelector('.hud2-status')?.textContent ?? '',
      rowInherits: vis(row) === vis(p), rowHidden: vis(row) === 'hidden' };
  });
  const balls = [...bar.querySelectorAll('.hud2-ball')].map((b) => {
    const s = getComputedStyle(b);
    return { id: Number(b.dataset.id), down: b.classList.contains('down'),
      ring: s.outlineStyle === 'solid' && parseFloat(s.outlineWidth) > 0 };
  });
  let lowest = null;
  try { const v = window.__rules?.matchState?.()?.lowest; lowest = typeof v === 'number' ? v : null; } catch { /* none */ }
  return { state: window.__test?.state?.() ?? null, player: window.__rules?.player?.() ?? null, lowest,
    pocketed: (window.__test?.balls?.() ?? []).filter((b) => b.id > 0 && b.pocketed).map((b) => b.id),
    solo: bar.classList.contains('solo'), look,
    seen: !look.off && look.display !== 'none' && look.visibility === 'visible' && Number(look.opacity) > 0,
    game: bar.querySelector('.hud2-game')?.textContent ?? '', plates, balls };
})()`;

// the live replay player's class on <html> (playback.js sets it while the
// player is up), set and removed here in one eval: the bar seen before it,
// under it and after it
const PB_LIVE = `(() => {
  const bar = document.getElementById('hud2-bar');
  if (!bar) return { err: 'no #hud2-bar' };
  const html = document.documentElement.classList;
  if (html.contains('ob-pb-live')) return { err: 'ob-pb-live is on <html> already' };
  const seen = () => {
    const cs = getComputedStyle(bar);
    return !bar.classList.contains('off') && cs.display !== 'none' && cs.visibility === 'visible'
      && Number(cs.opacity) > 0;
  };
  const before = seen();
  let under = null;
  html.add('ob-pb-live');
  try { under = seen(); } finally { html.remove('ob-pb-live'); }
  return { before, under, after: seen() };
})()`;

// the words the plates must carry, in the active locale
const WORDS = `({ p1: window.__i18n.t('scorebar.player', { player: 1 }),
  p2: window.__i18n.t('scorebar.player', { player: 2 }),
  toShoot: window.__i18n.t('scorebar.toShoot'), inHand: window.__i18n.t('state.ballInHand') })`;

// the score bar's fit, and what the side panel shows beside it
const FIT = `(() => {
  const bar = document.getElementById('hud2-bar');
  if (!bar) return { err: 'no #hud2-bar' };
  const cs = getComputedStyle(bar);
  const box = (el) => {
    if (!el || !el.getClientRects().length) return null;
    const r = el.getBoundingClientRect();
    return r.width >= 1 && r.height >= 1 ? { l: r.left, t: r.top, r: r.right, b: r.bottom } : null;
  };
  const h1 = document.querySelector('#hud h1[data-i18n]');
  const rack = document.getElementById('rack');
  const html = document.documentElement.classList;
  return { vw: innerWidth, z: bar.currentCSSZoom ?? 1,
    visible: cs.display !== 'none' && cs.visibility === 'visible' && Number(cs.opacity) > 0,
    off: bar.classList.contains('off'), htmlBar: html.contains('ob-hud2-bar'),
    htmlRack: html.contains('ob-hud2-bar-rack'),
    h1Shown: !!h1 && getComputedStyle(h1).display !== 'none',
    rackShown: !!rack && getComputedStyle(rack).display !== 'none',
    tracker: bar.querySelectorAll('.hud2-ball').length > 0,
    bar: box(bar), toolbar: box(document.getElementById('ob-toolbar')), hud: box(document.getElementById('hud')),
    over: [...bar.querySelectorAll('.hud2-plate, .hud2-slot')]
      .filter((el) => getComputedStyle(el).display !== 'none' && el.scrollWidth > el.clientWidth + 1)
      .map((el) => el.className) };
})()`;

function overlapPairs(rects) {
  const ids = Object.keys(rects).filter((id) => rects[id]);
  const pairs = [];
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const a = rects[ids[i]], b = rects[ids[j]];
      const w = Math.min(a.r, b.r) - Math.max(a.l, b.l);
      const h = Math.min(a.b, b.b) - Math.max(a.t, b.t);
      if (w > 1 && h > 1) pairs.push(`${ids[i]}|${ids[j]}`);
    }
  }
  return pairs;
}

async function waitReady(c, tries = Number(process.env.OB_E2E_READY_TRIES) || 200) {
  for (let i = 0; i < tries; i++) {
    await sleep(200);
    try { if (await c.eval('window.__test?.ready === true')) return true; } catch { /* navigating */ }
  }
  return false;
}

// the score bar mounts when hud.js's import of scorebar.js lands
async function waitBar(c) {
  for (let i = 0; i < 50; i++) {
    if (await c.eval(`!!document.getElementById('hud2-bar')`)) return true;
    await sleep(100);
  }
  return false;
}

// two animation frames (bounded) and a short settle: the resize handler and the relayout
async function settle(c, ms = 300) {
  await c.eval(`new Promise((r) => { requestAnimationFrame(() => requestAnimationFrame(() => r(true)));
    setTimeout(() => r(false), 2000); })`);
  await sleep(ms);
}

async function viewport(c, { width, height }) {
  await c.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 0, mobile: false });
  await settle(c);
  const got = await c.eval('[innerWidth, innerHeight]');
  if (got[0] !== width || got[1] !== height) throw new Error(`viewport ${width}x${height} reads ${got.join('x')}`);
}

async function locale(c, loc) {
  const got = await flipLocale(c, loc);
  if (!got.applied) throw new Error(`locale ${loc} did not apply: ${JSON.stringify(got)}`);
  await settle(c);
}

async function still(c, name) {
  if (!OUT) return;
  const { data } = await c.send('Page.captureScreenshot', { format: 'png' });
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, name), Buffer.from(data, 'base64'));
  console.log(`still ${path.join(OUT, name)}`);
}

// every root at `zoom` (missing roots fail too), reported under `check`
async function zoomsAre(c, zoom, check, where, roots = ROOTS) {
  const z = await c.eval(zoomsOf(roots));
  for (const [id, v] of Object.entries(z)) {
    if (v === null) fail(check, `#${id} is missing (${where})`);
    else if (Math.abs(v - zoom) > ZOOM_TOL) fail(check, `#${id} has zoom ${v} (${where}; wanted ${zoom.toFixed(4)})`);
  }
}

// 1) and 2) at one viewport
async function readStep(c, step, label, roots = ROOTS) {
  const where = `${label}, ${step.width}x${step.height}`;
  await zoomsAre(c, step.zoom, 'steps', where, roots);
  const boxes = await c.eval(CENSUS);
  for (const box of boxes) {
    if (Math.abs(box.zoom - step.zoom) > ZOOM_TOL) {
      fail('census', `${box.name} is visible chrome at zoom ${box.zoom} (${where}; the step is ${step.zoom.toFixed(4)})`);
    }
  }
  const names = new Set(boxes.map((b) => b.name));
  for (const id of IDLE) if (!names.has('#' + id)) fail('census', `#${id} is not in the census (${where})`);
}

// 3) at one step and locale, against the flag-off overlaps of the same pair
// (offPairs null: no overlap is allowed); `walked` names the controls the
// label walk must reach
async function geometry(c, step, loc, offPairs, label, walked = WALKED) {
  const where = `${loc}, ${step.width}x${step.height}${label ? ', ' + label : ''}`;
  const { vp, rects } = await c.eval(rectsOf(ROOTS));
  for (const id of IDLE) if (!rects[id]) fail('geometry', `#${id} has no box (${where})`);
  for (const [id, r] of Object.entries(rects)) {
    if (r && (r.l < -1 || r.t < -1 || r.r > vp.w + 1 || r.b > vp.h + 1)) {
      fail('geometry', `#${id} leaves the viewport (${where}): ${JSON.stringify(r)}`);
    }
  }
  const base = new Set(offPairs?.get(`${loc}@${step.width}`) ?? []);
  for (const p of overlapPairs(rects)) {
    if (!base.has(p)) fail('geometry', `#${p.replace('|', ' and #')} overlap (${where}); without the flag they do not`);
  }
  const walk = await c.eval(TRUNC);
  if (walk.bad.length) fail('geometry', `labels truncated (${where}): ${walk.bad.join(', ')}`);
  if (walk.toolbar < 1) fail('geometry', `the label walk reached no toolbar item (${where})`);
  for (const id of walked) if (!walk.seen.includes(id)) fail('geometry', `the label walk did not reach #${id} (${where})`);
}

// 4) the open-able portal at one step
async function portal(c, step) {
  const where = `${step.width}x${step.height}`;
  const got = await c.eval(PORTAL_OPEN);
  if (got.err) { fail('portal', `${got.err} (${where})`); return; }
  const { trig, list } = got;
  if (trig.zoom === null || Math.abs(trig.zoom - step.zoom) > ZOOM_TOL) {
    fail('portal', `the cue trigger has zoom ${trig.zoom} (${where}; its step is ${step.zoom.toFixed(4)})`);
  }
  if (list.zoom === null || Math.abs(list.zoom - step.zoom) > ZOOM_TOL) {
    fail('portal', `the cue listbox has zoom ${list.zoom} (${where}; its trigger's step is ${step.zoom.toFixed(4)})`);
  }
  const below = Math.abs(list.t - (trig.b + 4)) <= 2;
  const above = Math.abs(list.b - (trig.t - 4)) <= 2 || Math.abs(list.t - 8) <= 2;
  if (!below && !above) fail('portal', `the cue listbox is not on its trigger (${where}): ${JSON.stringify(got)}`);
  if (list.l > trig.l + 2 || list.r < trig.r - 2) {
    fail('portal', `the cue listbox does not span its trigger's column (${where}): ${JSON.stringify(got)}`);
  }
  await lines(c, step);
  // a still of the open list: the kit's chevron on the trigger and the check
  // on the selected option, as the step draws them
  await still(c, `hud2-list-${step.width}x${step.height}.png`);
  if (!(await c.eval(PORTAL_CLOSE))) fail('portal', `the cue listbox did not close, by Escape or a second press (${where})`);
}

// 9) the kit's two lines at one step, the cue list open: each side solid and
// drawn its width times the step (1.5 px at 4/3: 2 px); a part whose zoom is
// not the step's is skipped here (checks 1 and 4 fail it)
async function lines(c, step) {
  const where = `${step.width}x${step.height}`;
  const want = Math.round(KIT_LINE * step.zoom);
  const got = await c.eval(LINES);
  for (const [name, p] of [['the chevron on the cue trigger', got.chevron], ['the check on the selected option', got.check]]) {
    if (!p) { fail('lines', `${name} is missing (${where})`); continue; }
    if (p.zoom === null || Math.abs(p.zoom - step.zoom) > ZOOM_TOL) continue;
    for (const [side, style, width] of [['right', p.right, p.rightW], ['bottom', p.bottom, p.bottomW]]) {
      const drawn = width * p.zoom;
      if (style !== 'solid' || !(Math.abs(drawn - want) <= 0.01)) {
        fail('lines', `${name}'s ${side} line is ${style}, drawn ${Number(drawn.toFixed(3))} px (${where}; wanted `
          + `solid, ${want} px: ${KIT_LINE} px at zoom ${step.zoom.toFixed(4)})`);
      }
    }
  }
}

// wherever two players take turns, a turn or tracker read counts only on a bar
// that is seen, with exactly its two plates
function seenWithPlates(check, snap, where) {
  if (!snap.seen) fail(check, `the bar is not seen (${where}): ${JSON.stringify(snap.look)}`);
  const seats = snap.plates.map((p) => p.seat);
  if (JSON.stringify(seats) !== '[1,2]') fail(check, `the bar's plates are ${JSON.stringify(seats)}, not 1 and 2 (${where})`);
}

// where no two players take turns, a turn or tracker read counts only on a bar
// that is seen, with no plate shown
function seenAlone(check, snap, where) {
  if (!snap.seen) fail(check, `the bar is not seen (${where}): ${JSON.stringify(snap.look)}`);
  if (!snap.solo || snap.plates.some((p) => p.shown)) fail(check, `plates show where no two players take turns (${where})`);
}

// 6) whose turn, from one BAR read: want { seat: 1 | 2 | null (no seat lit),
// status: 'toShoot' | 'inHand', game (optional: the discipline the slot names) }
// or { solo: true } (no plates)
async function turn(c, snap, want, where) {
  if (!snap) { fail('turn', `there is no score bar (${where})`); return; }
  if (want.solo) { seenAlone('turn', snap, where); return; }
  seenWithPlates('turn', snap, where);
  if (snap.solo) { fail('turn', `the bar shows no plates (${where})`); return; }
  if (want.game) {
    const key = `game.${want.game}`;
    const name = await c.eval(`window.__i18n.t(${JSON.stringify(key)})`);
    if (typeof name !== 'string' || !name || name === key) fail('turn', `the locale has no name for ${key} (${where})`);
    else if (snap.game !== name) fail('turn', `the slot names ${JSON.stringify(snap.game)}, not ${JSON.stringify(name)} (${where})`);
  }
  const words = await c.eval(WORDS);
  for (const p of snap.plates) {
    const name = p.seat === 1 ? words.p1 : words.p2;
    if (!p.shown) fail('turn', `plate ${p.seat} is not shown (${where})`);
    if (p.name !== name) fail('turn', `plate ${p.seat} reads ${JSON.stringify(p.name)}, not ${JSON.stringify(name)} (${where})`);
    const lit = want.seat === p.seat;
    if (p.on !== lit) {
      fail('turn', `plate ${p.seat} is ${p.on ? '' : 'not '}lit (${where}; the seat to shoot is ${want.seat ?? 'none'})`);
    }
    if (lit) {
      const status = want.status === 'inHand' ? words.inHand : words.toShoot;
      if (p.status !== status || !p.rowInherits) {
        fail('turn', `plate ${p.seat}'s status reads ${JSON.stringify(p.status)}${p.rowInherits ? '' : ', hidden'}, not ${JSON.stringify(status)} (${where})`);
      }
    } else if (!p.rowHidden) {
      fail('turn', `plate ${p.seat}, not to shoot, shows its status ${JSON.stringify(p.status)} (${where})`);
    }
  }
}

// 7) the balls, from one BAR read: want { count, ring, seats | solo } (ring:
// the ball on is ringed; seats: two players take turns, so the bar must be
// seen with its two plates; solo: none do, so it must be seen with none)
function tracker(snap, want, where) {
  if (!snap) { fail('tracker', `there is no score bar (${where})`); return; }
  if (want.seats) seenWithPlates('tracker', snap, where);
  else if (want.solo) seenAlone('tracker', snap, where);
  const ids = snap.balls.map((b) => b.id);
  const wantIds = Array.from({ length: want.count }, (_, i) => i + 1);
  if (JSON.stringify(ids) !== JSON.stringify(wantIds)) {
    fail('tracker', `the bar draws the balls ${JSON.stringify(ids)}, not 1..${want.count} (${where})`);
  }
  for (const b of snap.balls) {
    const down = snap.pocketed.includes(b.id);
    if (b.down !== down) {
      fail('tracker', `ball ${b.id} is ${b.down ? '' : 'not '}drawn pocketed; the game holds it ${down ? '' : 'not '}pocketed (${where})`);
    }
  }
  if (want.ring && snap.lowest === null) fail('tracker', `the game projects no ball on (${where})`);
  const ringed = snap.balls.filter((b) => b.ring).map((b) => b.id);
  const wantRing = want.ring && snap.lowest !== null ? [snap.lowest] : [];
  if (JSON.stringify(ringed) !== JSON.stringify(wantRing)) {
    fail('tracker', `the bar rings ${JSON.stringify(ringed)}, not ${JSON.stringify(wantRing)} (${where})`);
  }
}

// 8) the bar's fit: want 'shown' or 'hidden' (where it cannot fit)
async function fit(c, want, where) {
  const f = await c.eval(FIT);
  if (f.err) { fail('fit', `${f.err} (${where})`); return; }
  if (want === 'hidden') {
    if (f.visible || !f.off || f.htmlBar || !f.h1Shown || !f.rackShown) {
      fail('fit', `where the bar cannot fit it shows, or the side panel lost its title or #rack (${where}): ${JSON.stringify(f)}`);
    }
    return;
  }
  if (!f.visible || f.off || !f.htmlBar) { fail('fit', `the bar does not show (${where}): ${JSON.stringify(f)}`); return; }
  if (f.h1Shown) fail('fit', `the side panel's title shows beside the bar (${where})`);
  if (f.tracker && (f.rackShown || !f.htmlRack)) fail('fit', `#rack shows beside the bar's balls (${where})`);
  const b = f.bar, gap = 8 * f.z;
  if (!b) { fail('fit', `the bar has no box (${where})`); return; }
  if (Math.abs((b.l + b.r) / 2 - f.vw / 2) > 2) fail('fit', `the bar is not centred (${where}): ${JSON.stringify(b)}`);
  if (Math.abs(b.t - 30 * f.z) > 1.5) fail('fit', `the bar's top is ${b.t}, not ${30 * f.z} (${where})`);
  if (b.l < -0.5 || b.r > f.vw + 0.5) fail('fit', `the bar leaves the viewport (${where}): ${JSON.stringify(b)}`);
  for (const [id, q] of [['ob-toolbar', f.toolbar], ['hud', f.hud]]) {
    if (q && b.l < q.r + gap - 0.5 && q.l < b.r + gap - 0.5 && b.t < q.b + gap - 0.5 && q.t < b.b + gap - 0.5) {
      fail('fit', `the bar comes within ${gap} px of #${id} (${where}): ${JSON.stringify({ bar: b, [id]: q })}`);
    }
  }
  if (f.over.length) fail('fit', `labels run out of the bar's plates or slot (${where}): ${f.over.join(', ')}`);
}

// a shot's settle: the BAR read at the first poll past PLAYBACK (a foul banner
// clears at 1.8 s and a won rack re-racks at 2.6 s, so the read is taken at
// the edge, with the state it belongs to)
async function settleShot(c, tag) {
  let snap = { state: 'PLAYBACK' };
  for (let i = 0; i < 150 && (snap?.state === 'PLAYBACK'); i++) {
    await sleep(400);
    snap = await c.eval(BAR);
  }
  if (!snap || snap.state === 'PLAYBACK') throw new Error(`${tag}: the shot never settled`);
  return snap;
}

async function shoot(c, layout, shot, tag) {
  if (layout) await c.eval(`__test.layout(${JSON.stringify(layout)})`);
  const e = await c.eval(`__test.shoot(${JSON.stringify(shot)})`);
  if (e) throw new Error(`${tag}: the shot was refused: ${e}`);
  return settleShot(c, tag);
}

const server = spawnStaticServer(webDir, PORT);
await sleep(700);
const url = (q) => `http://127.0.0.1:${PORT}/app.html?seed=1${q}`;
const offPairs = new Map(); // `${locale}@${width}` -> the overlapping root pairs without the flag

try {
  // ---- without the flag: zoom 1 everywhere, no score bar, and the overlap baseline
  {
    const c = await launchChrome(url(''), { port: CDP_PORT + 1, width: 2560, height: 1440 });
    try {
      if (!(await waitReady(c))) throw new Error('the boot without the flag never became ready');
      if (await c.eval(`document.documentElement.classList.contains('ob-hud2') || !!document.getElementById('ob-hud2-scale')`)) {
        fail('steps', 'a boot without ?obhud has the ob-hud2 class or the scale style');
      }
      for (const step of STEPS.slice(1)) {
        await viewport(c, step);
        await readStep(c, { ...step, zoom: 1 }, 'without the flag', ROOTS_OFF);
        for (const loc of step.width === 2560 ? LOCALES : LOCALES_2160) {
          await locale(c, loc);
          offPairs.set(`${loc}@${step.width}`, overlapPairs((await c.eval(rectsOf(ROOTS_OFF))).rects));
        }
        await locale(c, 'en');
        if (step.width === 2560) await still(c, 'hud1-2560x1440.png');
      }
      if (await c.eval(`!!document.getElementById('hud2-bar')
        || [...document.querySelectorAll('link')].some((l) => l.href.includes('/ui/scorebar.css'))`)) {
        fail('fit', 'a boot without ?obhud has the score bar or its sheet');
      }
    } finally { c.close(); }
  }

  // ---- with the flag: the steps, the census, the geometry, the portal and the
  // kit's lines, then the score bar through a rack (the turn, the tracker and the fit)
  {
    const c = await launchChrome(url('&obhud=2'), { port: CDP_PORT, width: 1920, height: 1080 });
    try {
      if (!(await waitReady(c))) throw new Error('the ?obhud=2 boot never became ready');
      if (!(await c.eval(`document.documentElement.classList.contains('ob-hud2') && !!document.getElementById('ob-hud2-scale')`))) {
        fail('steps', 'the ?obhud=2 boot lacks the ob-hud2 class or the scale style');
      }
      if (!(await waitBar(c))) fail('fit', 'the ?obhud=2 boot never mounted the score bar');
      if (ARM === 'no-step') await c.eval(`(document.getElementById('ob-hud2-scale')?.remove(), true)`);
      if (ARM === 'step-under') {
        // the 4/3 step written 1.333333, which single precision holds a hair under 4/3
        if (!(await c.eval(`(() => { const s = document.getElementById('ob-hud2-scale');
          if (!s || !s.textContent.includes('zoom: 1.3333334;')) return false;
          s.textContent = s.textContent.replace('zoom: 1.3333334;', 'zoom: 1.333333;'); return true; })()`))) {
          throw new Error('the step-under arm found no 4/3 step written 1.3333334 in the scale style');
        }
      }
      if (ARM === 'missed-root') {
        await c.eval(`(() => { const d = document.createElement('div'); d.id = 'ob-arm-root'; d.textContent = 'arm';
          d.style.cssText = 'position: fixed; left: 40%; bottom: 40%; width: 160px; height: 40px;';
          document.body.appendChild(d); return true; })()`);
      }
      if (ARM === 'overlap' || ARM === 'portal' || ARM === 'bar-ring' || ARM === 'bar-overlap') {
        const rule = {
          overlap: '#hud { top: 0 !important; right: 0 !important; }',
          portal: '.ob-select__list { zoom: 1 !important; }',
          'bar-ring': '#hud2-bar .hud2-ball.on { outline: none !important; }',
          'bar-overlap': '#hud2-bar { left: auto !important; right: 0 !important; margin: 0 !important; }'
            + ' #hud2-bar.off { visibility: visible !important; }',
        }[ARM];
        await c.eval(`(() => { const s = document.createElement('style'); s.id = 'ob-arm-plant';
          s.textContent = ${JSON.stringify(rule)}; document.head.appendChild(s); return true; })()`);
      }
      if (ARM === 'bar-turn') {
        await c.eval(`(() => { const p = document.querySelector('#hud2-bar .hud2-plate[data-seat="1"]');
          if (!p) return false;
          const hold = () => { if (!p.classList.contains('on')) p.classList.add('on'); };
          new MutationObserver(hold).observe(p, { attributes: true, attributeFilter: ['class'] });
          hold(); return true; })()`);
      }
      for (const step of STEPS) {
        const edge = EDGES.find((e) => e.width === step.width);
        if (edge) {
          await viewport(c, edge);
          await readStep(c, edge, 'with the flag');
        }
        await viewport(c, step);
        await readStep(c, step, 'with the flag');
        if (step.width === 1920) {
          await fit(c, 'shown', 'en, 1920x1080');
          await still(c, 'hud2-1920x1080.png');
          continue;
        }
        for (const loc of step.width === 2560 ? LOCALES : LOCALES_2160) {
          await locale(c, loc);
          await geometry(c, step, loc, offPairs);
          await fit(c, 'shown', `${loc}, ${step.width}x${step.height}`);
        }
        await locale(c, 'en');
        if (step.width === 2560) {
          await portal(c, step);
          await still(c, 'hud2-2560x1440.png');
        }
      }
      await viewport(c, NARROW);
      await fit(c, 'hidden', `en, ${NARROW.width}x${NARROW.height}`);

      // 6) to 8) through a rack, at 2560x1440: the break, a foul, a legal pot, the win
      await viewport(c, STEPS[1]);
      let snap = await c.eval(BAR);
      await turn(c, snap, { seat: 1, status: 'toShoot', game: 'nine_ball' }, 'the 9-ball break');
      tracker(snap, { count: 9, ring: true, seats: true }, 'the 9-ball break');
      // the e2e-rules shots: the 2 struck first while the 1 is lowest (a foul)
      snap = await shoot(c, [{ id: 0, x: 0, y: -0.4 }, { id: 2, x: 0, y: 0.2 },
        { id: 1, x: -0.5, y: -1.0 }, { id: 9, x: 0.4, y: 0.9 }],
      { v0: 2.0, phi: Math.PI / 2, theta: 0, a: 0, b: 0 }, 'the foul');
      if (snap.state !== 'BALL_IN_HAND' || snap.player !== 2) {
        throw new Error(`the foul: state ${snap.state}, seat ${snap.player}; want BALL_IN_HAND, 2`);
      }
      await turn(c, snap, { seat: 2, status: 'inHand' }, 'after a foul');
      tracker(snap, { count: 9, ring: true, seats: true }, 'after a foul');
      for (let i = 0; i < 20 && (await c.eval(`document.getElementById('banner').style.display`)) === 'block'; i++) {
        await sleep(200);
      }
      await settle(c);
      await still(c, 'hud2-foul-2560x1440.png');
      // ball in hand anywhere, then the 1 potted: player 2 keeps the table
      if (!(await c.eval('__test.placeCue(-0.2763932022500211, -0.5527864045000421)'))) {
        throw new Error('the pot: the cue placement was refused');
      }
      snap = await shoot(c, null, { v0: 2.2, phi: -2.0344439357957027, theta: 0, a: 0, b: -0.3 }, 'the pot');
      if (snap.state !== 'AIM' || snap.player !== 2 || !snap.pocketed.includes(1)) {
        throw new Error(`the pot: state ${snap.state}, seat ${snap.player}, pocketed ${JSON.stringify(snap.pocketed)}`);
      }
      await turn(c, snap, { seat: 2, status: 'toShoot' }, 'after a legal pot');
      // the ball on moves to the 2 here, and the bar takes it from aim.js's next
      // frame (hud.setMatch on aim's own signature change): read the balls after it
      await settle(c);
      tracker(await c.eval(BAR), { count: 9, ring: true, seats: true }, 'after a legal pot');
      // the 9 alone, potted: the rack is won, and no seat is to shoot
      snap = await shoot(c, [{ id: 0, x: 0, y: 0 }, { id: 9, x: 0.38903252247502133, y: 0.7780650449500427 }],
        { v0: 2.5, phi: 1.1071487177940904, theta: 0, a: 0, b: 0 }, 'the win');
      if (snap.state !== 'WIN') throw new Error(`the win: state ${snap.state}`);
      await turn(c, snap, { seat: null }, 'the rack won');
      await sleep(3200); // the won rack re-racks 2.6 s after the win

      // 10-ball, by the game selector's own path
      if (await c.eval('window.__settings.changeGame("ten_ball", { skipConfirm: true })') !== true) {
        throw new Error('10-ball: changeGame(ten_ball) failed');
      }
      let ms = null;
      for (let i = 0; i < 25 && ms?.phase !== 'break'; i++) { await sleep(200); ms = await c.eval('window.__rules.matchState()'); }
      if (ms?.phase !== 'break') throw new Error(`10-ball: the match state is ${JSON.stringify(ms)}`);
      await settle(c);
      snap = await c.eval(BAR);
      await turn(c, snap, { seat: snap?.player, status: 'toShoot', game: 'ten_ball' }, 'the 10-ball break');
      tracker(snap, { count: 10, ring: true, seats: true }, 'the 10-ball break');
      await fit(c, 'shown', 'en, 2560x1440, 10-ball');
      await still(c, 'hud2-10ball-2560x1440.png');

      // the sandbox: no seats, so no plates, and no ball on
      await c.eval(`(window.__settings.changeMode('playground'), true)`);
      await settle(c);
      snap = await c.eval(BAR);
      await turn(c, snap, { solo: true }, 'the sandbox');
      tracker(snap, { count: 10, ring: false, solo: true }, 'the sandbox');
    } finally { c.close(); }
  }

  // ---- 5) scope, with the shell built: the hall keeps 1; back at the table, the
  // step, and the toolbar with its hall pill (built here) takes checks 3 and 8
  {
    const c = await launchChrome(url('&obhud=2&obshell=1'), { port: CDP_PORT + 2, width: 2560, height: 1440 });
    try {
      if (!(await waitReady(c))) throw new Error('the ?obhud=2&obshell=1 boot never became ready');
      if (!(await waitBar(c))) fail('fit', 'the ?obhud=2&obshell=1 boot never mounted the score bar');
      if (ARM === 'hall-zoom') {
        await c.eval(`(() => { const s = document.createElement('style'); s.id = 'ob-arm-hall';
          s.textContent = 'html.ob-hud2.ob-shell-open :is(${ROOTS.map((id) => '#' + id).join(', ')}) { zoom: 1.333333 !important; }';
          document.head.appendChild(s); return true; })()`);
      }
      await viewport(c, STEPS[1]);
      const opened = await c.eval(`(async () => {
        if (!window.__shell) return 'no shell';
        if (!document.documentElement.classList.contains('ob-shell-open')) window.__shell.openShell();
        for (let i = 0; i < 50; i++) {
          if (document.documentElement.classList.contains('ob-shell-open')) return 'open';
          await new Promise((r) => setTimeout(r, 200));
        }
        return 'never opened';
      })()`);
      if (opened !== 'open') throw new Error(`the hall: ${opened}`);
      await settle(c);
      await zoomsAre(c, 1, 'scope', 'the hall open, 2560x1440');
      if (await c.eval(`(() => { const b = document.getElementById('hud2-bar');
        return !!b && getComputedStyle(b).visibility !== 'hidden'; })()`)) {
        fail('scope', 'the score bar shows over the open hall');
      }
      const closed = await c.eval(`(async () => {
        window.__shell.quickPlay();
        for (let i = 0; i < 75; i++) {
          if (!document.documentElement.classList.contains('ob-shell-open')) return 'closed';
          await new Promise((r) => setTimeout(r, 200));
        }
        return 'never closed';
      })()`);
      if (closed !== 'closed') throw new Error(`back to the table: ${closed}`);
      await settle(c);
      await zoomsAre(c, STEPS[1].zoom, 'scope', 'back at the table, 2560x1440');
      for (const step of STEPS.slice(1)) {
        await viewport(c, step);
        for (const loc of step.width === 2560 ? LOCALES : LOCALES_2160) {
          await locale(c, loc);
          await geometry(c, step, loc, null, 'the shell boot', [...WALKED, 'ob-shell-open']);
          await fit(c, 'shown', `${loc}, ${step.width}x${step.height}, the shell boot`);
          if (step.width === 2560 && loc === 'en') {
            // the bar just read as shown: under the live replay player's class it hides
            const pb = await c.eval(PB_LIVE);
            if (pb.err) fail('scope', `${pb.err} (the live replay player's class, en, 2560x1440)`);
            else if (!pb.before || pb.under !== false || !pb.after) {
              fail('scope', `under the live replay player's class the score bar reads ${JSON.stringify(pb)}; want seen `
                + 'before, hidden under it, seen after (en, 2560x1440)');
            }
          }
        }
        await locale(c, 'en');
      }
    } finally { c.close(); }
  }
} catch (e) {
  fail('harness', e?.message ?? String(e));
} finally {
  await stopStaticServer(server);
}

const armTail = ARM ? ` (arm ${ARM}; failed checks: ${[...failed].sort().join(', ') || 'none'})` : '';
console.log((process.exitCode ? 'E2E-HUD2 FAIL' : 'E2E-HUD2 PASS') + armTail);
