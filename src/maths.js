// Maths levels and question generators. Pure module.
// A question: { prompt, visual (svg string), choices: [{label, value, svg?}], answer, easier() }.
// easier() gives a simpler version straight after a miss, so he is never left stuck.

import { vehicleSvg, dotsSvg, tenFrameSvg, shapeSvg, clockSvg, COLOURS } from './art.js';
import { shuffle } from './scheduler.js';

export const LEVELS = [
  { id: 'M1a', name: 'Numbers 21 to 50' },
  { id: 'M1b', name: 'Numbers to 100' },
  { id: 'M1c', name: 'Counting on' },
  { id: 'M1d', name: 'Counting back from 20' },
  { id: 'M1e', name: 'Counting in 2s and 10s' },
  { id: 'M2a', name: 'Ways to make 5' },
  { id: 'M2b', name: 'Ways to make 10' },
  { id: 'M3a', name: 'One more, one less' },
  { id: 'M3b', name: 'Adding stories' },
  { id: 'M3c', name: 'Taking away stories' },
  { id: 'M3d', name: 'Doubles' },
  { id: 'M3e', name: 'Halves' },
  { id: 'M4a', name: 'More, fewer, the same' },
  { id: 'M4b', name: '1st, 2nd, 3rd' },
  { id: 'M4c', name: 'Longest and shortest' },
  { id: 'M5a', name: 'Patterns' },
  { id: 'M5b', name: 'Shapes (flat and solid)' },
  { id: 'M5c', name: 'In front, behind, between' },
  { id: 'M5d', name: "O'clock times" },
];

export const levelIndex = (id) => LEVELS.findIndex((l) => l.id === id);

const ri = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
const num = (n) => ({ label: String(n), value: String(n) });

// Distinct numeric choices around the answer, all >= 0.
function numberChoices(answer, rng, spread = [1, 2, 10]) {
  const set = new Set([answer]);
  const cands = shuffle(spread.flatMap((d) => [answer + d, answer - d]), rng).filter((n) => n >= 0);
  for (const c of cands) { if (set.size >= 3) break; set.add(c); }
  let k = 3;
  while (set.size < 3) set.add(answer + k++);
  return shuffle([...set], rng).map(num);
}

const row = (svgs) => `<div class="row">${svgs.join('')}</div>`;
const KINDS = ['car', 'bus', 'truck', 'tractor', 'train', 'digger'];
const COLOUR_NAMES = ['red', 'blue', 'green', 'yellow'];

const G = {
  M1a: (rng) => findNumber(ri(rng, 21, 50), rng, 'M1a'),
  M1b: (rng) => findNumber(ri(rng, 51, 99), rng, 'M1b'),
  M1c: (rng, small = false) => {
    const s = small ? ri(rng, 3, 6) : ri(rng, 5, 15), k = ri(rng, 2, small ? 2 : 4);
    const kind = KINDS[ri(rng, 0, 2)];
    return {
      prompt: `There are ${s} ${kind}s. ${k} more come. How many now?`,
      visual: `<div class="big-num">${s}</div><div class="plus">+</div>${row(Array.from({ length: k }, () => vehicleSvg(kind, 'blue', 70)))}`,
      choices: numberChoices(s + k, rng), answer: String(s + k), easier: () => G.M1c(rng, true),
    };
  },
  M1d: (rng, small = false) => {
    const n = small ? ri(rng, 3, 10) : ri(rng, 6, 20);
    return {
      prompt: `Count back. What comes before ${n}?`,
      visual: numberLine([n - 2, n - 1, n, n + 1].filter((x) => x >= 0), n - 1),
      choices: numberChoices(n - 1, rng, [2, 1]), answer: String(n - 1), easier: () => G.M1d(rng, true),
    };
  },
  M1e: (rng, small = false) => {
    const step = small ? 10 : rng() < 0.5 ? 2 : 10;
    const start = step === 10 ? 10 * ri(rng, 1, small ? 1 : 5) : 2 * ri(rng, 1, 4);
    const seq = [0, 1, 2, 3].map((i) => start + i * step);
    return {
      prompt: `Count in ${step}s. What comes next?`,
      visual: `<div class="seq">${seq.map((x) => `<span>${x}</span>`).join('')}<span class="blank">?</span></div>`,
      choices: numberChoices(start + 4 * step, rng, [step === 2 ? 1 : 1, step, 2]), answer: String(start + 4 * step),
      easier: () => G.M1e(rng, true),
    };
  },
  M2a: (rng) => bonds(5, rng),
  M2b: (rng) => bonds(10, rng),
  M3a: (rng, small = false) => {
    const n = small ? ri(rng, 2, 9) : ri(rng, 5, 19), more = rng() < 0.5;
    const ans = more ? n + 1 : n - 1;
    return {
      prompt: `What is one ${more ? 'more' : 'less'} than ${n}?`,
      visual: tenFrameSvg(n, { size: 220 }),
      choices: numberChoices(ans, rng, [2, 1]), answer: String(ans), easier: () => G.M3a(rng, true),
    };
  },
  M3b: (rng, small = false) => {
    const a = ri(rng, 1, small ? 3 : 6), b = ri(rng, 1, small ? 2 : 10 - a);
    return {
      prompt: `${a} people are on the bus. ${b} more get on. How many now?`,
      visual: `${vehicleSvg('bus', 'red', 150)}<div class="sum">${dotsOrFrame(a)}<span class="plus">+</span>${dotsOrFrame(b, '#f28c28')}</div>`,
      choices: numberChoices(a + b, rng, [1, 2]), answer: String(a + b), easier: () => G.M3b(rng, true),
    };
  },
  M3c: (rng, small = false) => {
    const a = small ? ri(rng, 3, 5) : ri(rng, 4, 10), b = ri(rng, 1, small ? 2 : a - 1);
    return {
      prompt: `${a} people are on the bus. ${b} get off. How many are left?`,
      visual: `${vehicleSvg('bus', 'green', 150)}${crossedDots(a, b)}`,
      choices: numberChoices(a - b, rng, [1, 2]), answer: String(a - b), easier: () => G.M3c(rng, true),
    };
  },
  M3d: (rng, small = false) => {
    const n = ri(rng, 1, small ? 3 : 5);
    return {
      prompt: `Double ${n}. ${n} and ${n} more makes?`,
      visual: `<div class="sum">${dotsSvg(n, { size: 110 })}<span class="plus">+</span>${dotsSvg(n, { size: 110 })}</div>`,
      choices: numberChoices(2 * n, rng, [1, 2]), answer: String(2 * n), easier: () => G.M3d(rng, true),
    };
  },
  M3e: (rng, small = false) => {
    const n = 2 * ri(rng, 1, small ? 3 : 5);
    return {
      prompt: `Share ${n} sweets fairly between 2 people. How many each?`,
      visual: tenFrameSvg(n, { size: 220, fill: '#ef7fb0' }),
      choices: numberChoices(n / 2, rng, [1, 2]), answer: String(n / 2), easier: () => G.M3e(rng, true),
    };
  },
  M4a: (rng, small = false) => {
    const a = ri(rng, 1, small ? 5 : 10);
    let b = rng() < 0.2 ? a : ri(rng, 1, small ? 5 : 10);
    if (small && b === a) b = a === 1 ? 4 : 1;
    const ans = a === b ? 'same' : a > b ? 'left' : 'right';
    return {
      prompt: 'Which has more? Or are they the same?',
      visual: '',
      choices: [
        { label: '', value: 'left', svg: tenFrameSvg(a, { size: 150 }) },
        { label: '', value: 'right', svg: tenFrameSvg(b, { size: 150, fill: '#3aa655' }) },
        { label: 'the same', value: 'same' },
      ],
      answer: ans, easier: () => G.M4a(rng, true),
    };
  },
  M4b: (rng) => {
    const order = shuffle(COLOUR_NAMES, rng).slice(0, 3); // order[0] is in front (1st)
    const place = ri(rng, 1, 3);
    const word = ['1st', '2nd', '3rd'][place - 1];
    return {
      prompt: `It's a race to the flag! Which car is ${word}?`,
      visual: `<div class="race">${[...order].reverse().map((c) => vehicleSvg('car', c, 110)).join('')}<span class="flag">🏁</span></div>`,
      choices: shuffle(order, rng).map((c) => ({ label: c, value: c, svg: vehicleSvg('car', c, 70) })),
      answer: order[place - 1], easier: () => G.M4b(rng),
    };
  },
  M4c: (rng) => {
    const lens = shuffle([2, 3, 5], rng);
    const longest = rng() < 0.5;
    const target = longest ? Math.max(...lens) : Math.min(...lens);
    return {
      prompt: `Which train is the ${longest ? 'longest' : 'shortest'}?`,
      visual: '',
      choices: lens.map((n) => ({ label: '', value: String(n), svg: trainOf(n) })),
      answer: String(target), easier: () => G.M4c(rng),
    };
  },
  M5a: (rng, small = false) => {
    const kinds = shuffle(['car', 'bus', 'tractor', 'boat'], rng);
    const unit = small || rng() < 0.5 ? [kinds[0], kinds[1]] : rng() < 0.5 ? [kinds[0], kinds[1], kinds[1]] : [kinds[0], kinds[1], kinds[2]];
    const seq = Array.from({ length: 6 }, (_, i) => unit[i % unit.length]);
    const next = unit[6 % unit.length];
    const opts = shuffle([...new Set([next, ...unit, kinds[3]])].slice(0, 3), rng);
    if (!opts.includes(next)) opts[0] = next;
    return {
      prompt: 'What comes next in the pattern?',
      visual: `<div class="row">${seq.map((k) => vehicleSvg(k, 'blue', 62)).join('')}<span class="blank">?</span></div>`,
      choices: shuffle(opts, rng).map((k) => ({ label: '', value: k, svg: vehicleSvg(k, 'blue', 80) })),
      answer: next, easier: () => G.M5a(rng, true),
    };
  },
  M5b: (rng) => {
    const flat = ['circle', 'square', 'triangle', 'rectangle', 'star', 'oval'];
    const solid = ['cube', 'cylinder', 'sphere', 'cone'];
    const pool = rng() < 0.5 ? flat : solid;
    const opts = shuffle(pool, rng).slice(0, 3);
    const target = opts[ri(rng, 0, 2)];
    return {
      prompt: `Find the ${target}.`,
      visual: `<div class="word-big">${target}</div>`,
      choices: opts.map((s) => ({ label: '', value: s, svg: shapeSvg(s, 100) })),
      answer: target, easier: () => G.M5b(rng),
    };
  },
  M5c: (rng) => {
    const kinds = shuffle(['car', 'bus', 'tractor', 'truck'], rng).slice(0, 3); // kinds[0] is at the front
    const between = rng() < 0.5;
    return {
      prompt: between ? `What is between the ${kinds[0]} and the ${kinds[2]}?` : `What is in front of the ${kinds[1]}?`,
      visual: `<div class="race">${[...kinds].reverse().map((k) => vehicleSvg(k, 'orange', 100)).join('')}<span class="arrow">➜</span></div>`,
      choices: shuffle(kinds, rng).map((k) => ({ label: k, value: k, svg: vehicleSvg(k, 'orange', 70) })),
      answer: between ? kinds[1] : kinds[0], easier: () => G.M5c(rng),
    };
  },
  M5d: (rng) => {
    const h = ri(rng, 1, 12);
    const opts = shuffle([...new Set([h, (h % 12) + 1, ((h + 5) % 12) + 1])], rng);
    return {
      prompt: 'What time is it?',
      visual: clockSvg(h, 200),
      choices: opts.map((x) => ({ label: `${x} o'clock`, value: String(x) })),
      answer: String(h), easier: () => G.M5d(rng),
    };
  },
};

function findNumber(n, rng, level) {
  const swapped = Number(String(n).split('').reverse().join(''));
  const set = new Set([n, swapped !== n && swapped > 0 ? swapped : n + 10, n + 1]);
  if (set.size < 3) set.add(n - 1);
  return {
    prompt: `Find the number ${n}.`,
    say: String(n),
    visual: '<div class="hint">Tap the number you hear.</div>',
    choices: shuffle([...set].slice(0, 3), rng).map(num),
    answer: String(n),
    easier: () => findNumber(ri(rng, 11, 30), rng, level),
  };
}

function bonds(total, rng) {
  const out = ri(rng, 1, total - 1);
  return {
    prompt: `${total} cars altogether. ${out} are outside. How many are in the garage?`,
    visual: `<div class="garage">${tenFrameSvg(out, { size: 220, fill: '#e94b3c', ghost: total - out })}</div>`,
    choices: numberChoices(total - out, rng, [1, 2]), answer: String(total - out),
    easier: () => bonds(5, rng),
  };
}

function numberLine(nums, blank) {
  return `<div class="seq">${nums.map((x) => (x === blank ? '<span class="blank">?</span>' : `<span>${x}</span>`)).join('')}</div>`;
}

function dotsOrFrame(n, fill) {
  return n <= 6 ? dotsSvg(n, { size: 100, fill }) : tenFrameSvg(n, { size: 150, fill });
}

function crossedDots(a, b) {
  const dots = Array.from({ length: a }, (_, i) => (i >= a - b ? '<span class="dot gone"></span>' : '<span class="dot"></span>')).join('');
  return `<div class="dots">${dots}</div>`;
}

function trainOf(n) {
  const w = 30 + n * 26;
  const cars = Array.from({ length: n }, (_, i) => `<rect x="${30 + i * 26}" y="14" width="22" height="18" rx="3" fill="${COLOURS.green}" stroke="#1d2433" stroke-width="2"/><circle cx="${36 + i * 26}" cy="34" r="4" fill="#1d2433"/><circle cx="${46 + i * 26}" cy="34" r="4" fill="#1d2433"/>`).join('');
  return `<svg viewBox="0 0 ${w} 40" width="${w * 1.6}" height="64" role="img" aria-label="train with ${n} carriages"><rect x="2" y="8" width="26" height="24" rx="4" fill="${COLOURS.red}" stroke="#1d2433" stroke-width="2"/><circle cx="10" cy="34" r="4" fill="#1d2433"/><circle cx="22" cy="34" r="4" fill="#1d2433"/>${cars}</svg>`;
}

export function question(levelId, rng = Math.random) {
  const gen = G[levelId] ?? G.M1a;
  return gen(rng);
}

// A maths round: mostly his level, with one review question from the level below.
export function roundFor(levelId, n = 6, rng = Math.random) {
  const idx = Math.max(0, levelIndex(levelId));
  const qs = Array.from({ length: n }, () => question(LEVELS[idx].id, rng));
  if (idx > 0) qs[ri(rng, 0, n - 2)] = question(LEVELS[idx - 1].id, rng);
  return qs;
}

// Move up after two sessions at 90%+, back one level after two under 60%.
export function adjustMathsLevel(levelId, history) {
  const idx = Math.max(0, levelIndex(levelId));
  const recent = history.filter((h) => h.level === levelId).slice(-2).map((h) => h.correct / Math.max(1, h.total));
  if (recent.length === 2 && recent.every((a) => a >= 0.9)) return LEVELS[Math.min(LEVELS.length - 1, idx + 1)].id;
  if (recent.length === 2 && recent.every((a) => a < 0.6)) return LEVELS[Math.max(0, idx - 1)].id;
  return levelId;
}
