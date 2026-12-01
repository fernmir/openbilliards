// Copyright (c) Meta Platforms, Inc. and affiliates.

// scorebar.js — the table screen's score bar, under main.js's ob-hud2 boot
// flag. hud.js loads this leaf by a guarded dynamic import and hands it three
// inputs: the seat to shoot (hud.setTurn, new with the bar, from flow.js
// renderText), the balls and the ball set's id (hud.setRack, as the side
// panel's #rack gets them on flow's state changes), and the ruleset
// projection (hud.setMatch, which aim.js calls when its own signature
// changes). A signature latch here returns early when nothing drawn has
// changed. The bar shows the two players, whose turn it is and whether that
// player has ball in hand, the discipline, and for 9-ball and 10-ball the
// balls in their own paint: the pocketed ones as empty rings, the ball on
// ringed in the accent. Nothing here judges; every value is one the game
// already holds.
//
// The look is ui/scorebar.css (its header says what is a token, a kit role or
// a size). The bar is built only once that sheet applies, so it is never drawn
// unstyled, and where the sheet fails there is no bar. It is passive chrome
// (no pointer target). It shows only when it has something to say (the
// plates, or the balls), and only where it meets neither the toolbar nor the
// side panel and stays in the viewport; where it does not show, the side
// panel's title and #rack show as before. Under the open hall and the live
// replay player it hides itself, as each of them hides the screen's other
// roots, and a coarse pointer's screen keeps its own layout, without the bar.
//
// OWNERSHIP (the ownership ledger (internal)): a leaf. Own DOM (#hud2-bar), its sheet
// (ui/scorebar.css, linked at CSS_V) and two classes on <html>: ob-hud2-bar
// while the bar shows (the side panel's title hides) and ob-hud2-bar-rack
// while it shows the balls (#rack hides). i18n.js and ballset.js through
// namespaces (rule 5: a stale pairing degrades, it never breaks). No game,
// machine or settings state, and nothing at module evaluation.
import * as i18nNs from './i18n.js';
import * as ballsetNs from './ballset.js';

/** ui/scorebar.css version — bump on every edit to that sheet (the
 * OWNERSHIP CSS addendum: the version lives in the module that links it). */
const CSS_V = '004';

// the disciplines whose slot holds the balls; the others show their name only
const TRACKER_GAMES = new Set(['nine_ball', 'ten_ball']);

const t = (key, params) => i18nNs.t(key, params);

function make(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

/** [paint, stripe base] for ball `id`, by the table's own rule (ballset.js
 * ballVisual): a styled pool set's paint, else the WPA paint; a stripe's
 * caps take the set's stripeBase, else the cue ivory. A stale ballset.js
 * without poolSetStyle degrades to the WPA paint. */
function paint(setId, id) {
  const styled = typeof ballsetNs.poolSetStyle === 'function' ? ballsetNs.poolSetStyle(setId, id) : null;
  const hex = styled ? styled[0] : ballsetNs.BALL_COLORS?.[id]?.[0];
  const base = styled?.[1]?.stripeBase ?? ballsetNs.BALL_COLORS?.[0]?.[0];
  return [hex ?? null, base ?? null];
}

/** The sheet, linked once; resolves true once it applies (false when it
 * failed: the bar is never drawn unstyled). */
let sheet = null;
function ensureSheet() {
  if (sheet) return sheet;
  const href = new URL(`./ui/scorebar.css?v=${CSS_V}`, import.meta.url).href;
  sheet = new Promise((resolve) => {
    let link = [...document.querySelectorAll('link[rel="stylesheet"]')].find((l) => l.href === href);
    if (link?.sheet) { resolve(true); return; }
    if (!link) {
      link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      document.head.appendChild(link);
    }
    link.addEventListener('load', () => resolve(true), { once: true });
    link.addEventListener('error', () => resolve(false), { once: true });
  });
  return sheet;
}

let api = null;

/** Mount the bar once and return { update(input) }. input: { turn: null |
 * { player: 1|2, inHand, solo, over, game }, balls: [{ id, pocketed }] (ids
 * 1..n, ascending), ballset, match: null | the ruleset projection }. opts.pulse
 * (optional) is hud.js's motion pulse, given a ball that has just gone down,
 * as the side panel's chips get it. hud.js calls this after its import lands,
 * under the flag only. The bar is built once its sheet applies; until then,
 * and for good where the sheet fails, update only records the input. */
export function mountScoreBar(opts = {}) {
  if (api) return api;
  const pulse = typeof opts.pulse === 'function' ? opts.pulse : null;
  let input = { turn: null, balls: [], ballset: undefined, match: null };
  let render = null; // the built bar's render(force)
  ensureSheet().then((ok) => {
    if (!ok) return; // no sheet, no bar: the side panel's title and #rack stay
    render = build(pulse, () => input);
    render(true);
  }).catch(() => {});
  api = {
    update(next) {
      if (next) input = next;
      render?.(false);
    },
  };
  return api;
}

/** Build the bar into the page and return its render(force); current() reads
 * the latest input. */
function build(pulse, current) {
  const root = make('div', 'solo off');
  root.id = 'hud2-bar';
  const plates = [1, 2].map((seat) => {
    const plate = make('div', 'hud2-plate');
    plate.dataset.seat = String(seat);
    const name = make('span', 'hud2-name ob-title');
    const turnRow = make('span', 'hud2-turn');
    const dot = make('span', 'hud2-dot');
    dot.setAttribute('aria-hidden', 'true');
    const status = make('span', 'hud2-status ob-caps');
    turnRow.append(dot, status);
    plate.append(name, turnRow);
    return { seat, plate, name, status };
  });
  const slot = make('div', 'hud2-slot');
  const gameEl = make('span', 'hud2-game ob-caps');
  const ballsEl = make('span', 'hud2-balls');
  slot.append(gameEl, ballsEl);
  root.append(plates[0].plate, slot, plates[1].plate);
  document.body.appendChild(root);

  let sig = null;
  let shown = false; // the bar has something to say: the plates, or the balls
  let trackerShown = false;
  let prevDown = null; // pocketed ids at the last render (null: none yet)

  function ball(b, setId, lowest) {
    const e = make('span', 'hud2-ball');
    e.dataset.id = String(b.id);
    if (b.pocketed) {
      e.classList.add('down');
    } else {
      const [hex, base] = paint(setId, b.id);
      if (hex) e.style.setProperty('--ball', hex);
      if (b.id >= 9 && b.id <= 15) {
        e.classList.add('stripe');
        if (base) e.style.setProperty('--base', base);
      }
      if (b.id === 8) e.classList.add('dark');
      if (b.id === lowest) e.classList.add('on');
    }
    e.append(make('span', 'hud2-num', String(b.id)));
    return e;
  }

  // the discipline before flow's first setTurn: the side panel title's key
  function titleGame() {
    const key = document.querySelector('#hud h1[data-i18n]')?.dataset.i18n ?? '';
    return key.startsWith('game.') ? key.slice(5) : 'nine_ball';
  }

  function render(force) {
    const input = current();
    const turn = input.turn;
    const game = turn?.game ?? titleGame();
    // the plates' words are new keys: a stale cached dictionary without them
    // shows no plates, never a raw key (the mixed-cache law)
    const words = i18nNs.hasLocal?.('scorebar.player') === true
      && i18nNs.hasLocal?.('scorebar.toShoot') === true;
    const solo = !turn || turn.solo === true || !words;
    const seat = turn?.player === 2 ? 2 : 1;
    const over = turn?.over === true; // the rack is won: nobody is to shoot
    const inHand = turn?.inHand === true;
    const list = TRACKER_GAMES.has(game) && Array.isArray(input.balls) ? input.balls : [];
    const lowest = typeof input.match?.lowest === 'number' ? input.match.lowest : null;
    const next = JSON.stringify([game, solo, seat, over, inHand, input.ballset ?? null, lowest,
      list.map((b) => [b.id, !!b.pocketed])]);
    if (!force && next === sig) return;
    sig = next;
    root.classList.toggle('solo', solo);
    // both plates carry the status words and only the lit plate shows its row,
    // so the two names sit on one line in every script
    const status = words ? t(inHand ? 'state.ballInHand' : 'scorebar.toShoot') : '';
    for (const p of plates) {
      p.plate.classList.toggle('on', !solo && !over && p.seat === seat);
      p.name.textContent = words ? t('scorebar.player', { player: p.seat }) : '';
      p.status.textContent = status;
    }
    gameEl.textContent = t('game.' + game);
    const els = list.map((b) => ball(b, input.ballset, lowest));
    ballsEl.replaceChildren(...els);
    if (pulse && prevDown) {
      list.forEach((b, i) => { if (b.pocketed && !prevDown.has(b.id)) pulse(els[i]); });
    }
    prevDown = new Set(list.filter((b) => b.pocketed).map((b) => b.id));
    trackerShown = list.length > 0;
    shown = !solo || trackerShown;
    scheduleFit();
  }

  // ---- the fit: hide where the bar would meet the toolbar or the side panel
  const watched = new Set();
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => scheduleFit()) : null;
  let fitQueued = false;
  function scheduleFit() {
    if (fitQueued) return;
    fitQueued = true;
    requestAnimationFrame(() => {
      fitQueued = false;
      // chrome: a fit's error never reaches the page; the bar stands down
      try { fit(); } catch { show(false); }
    });
  }
  function fit() {
    const others = ['ob-toolbar', 'hud'].map((id) => document.getElementById(id)).filter(Boolean);
    for (const o of [root, ...others]) {
      if (ro && !watched.has(o)) { watched.add(o); ro.observe(o); }
    }
    let fits = shown;
    if (fits) {
      const r = root.getBoundingClientRect();
      const gap = 8 * (root.currentCSSZoom ?? 1);
      fits = r.width >= 1 && r.left >= 0 && r.right <= innerWidth;
      for (const o of others) {
        if (!fits || !o.getClientRects().length) continue;
        const q = o.getBoundingClientRect();
        if (q.width < 1 || q.height < 1) continue;
        if (r.left < q.right + gap && q.left < r.right + gap
          && r.top < q.bottom + gap && q.top < r.bottom + gap) fits = false;
      }
    }
    show(fits);
  }
  // the bar and the two classes on <html> change together
  function show(fits) {
    root.classList.toggle('off', !fits);
    const html = document.documentElement.classList;
    html.toggle('ob-hud2-bar', fits);
    html.toggle('ob-hud2-bar-rack', fits && trackerShown);
  }

  addEventListener('resize', scheduleFit);
  // chrome: an error of the bar's never stops the locale's other listeners
  i18nNs.onLocaleChange?.(() => { try { render(true); } catch { /* the bar keeps its last words */ } });
  return render;
}
