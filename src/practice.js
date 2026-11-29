// Free-play games for the Words and Numbers categories. Pure module: every question is built from what he can
// read today (a knowledge object from phonics.js), and tests check the traps (homophones, same-sounding letters).
// Why each game is here (the evidence behind it) is in HANDOVER.md, "Session 3".

import { canRead, canReadSentence, segment, EXAMPLES, CLUSTER_WORDS, PHASE2, PHASE3, PHASE5, TRICKY } from './phonics.js';
import { LEVELS, question, levelIndex } from './maths.js';

// One clear picture per word. Words without an emoji a toddler can't misread are left out.
export const WORD_PICS = {
  cat: '🐱', dog: '🐶', pig: '🐷', hen: '🐔', fox: '🦊', bus: '🚌', sun: '☀️', bed: '🛏️', hat: '🎩', egg: '🥚',
  fish: '🐟', ship: '🚢', duck: '🦆', sock: '🧦', bell: '🔔', box: '📦', bug: '🐛', frog: '🐸', crab: '🦀', drum: '🥁',
  tent: '⛺', train: '🚆', truck: '🚚', clock: '🕐', milk: '🥛', moon: '🌙', rain: '🌧️', boat: '⛵', coat: '🧥', car: '🚗',
  star: '⭐', fork: '🍴', cow: '🐄', owl: '🦉', book: '📖', tree: '🌳', bee: '🐝', sheep: '🐑', goat: '🐐', snail: '🐌',
  snake: '🐍', cake: '🎂', bike: '🚲', kite: '🪁', nose: '👃', bone: '🦴', boy: '👦', toy: '🧸', girl: '👧', bird: '🐦',
  cloud: '☁️', house: '🏠', key: '🔑', whale: '🐳', phone: '📱', ring: '💍', chick: '🐤', chips: '🍟', shell: '🐚',
  foot: '🦶', hand: '✋', leg: '🦵', ear: '👂', rocket: '🚀', jet: '✈️', pen: '🖊️', web: '🕸️', van: '🚐', zip: '🤐',
};

// Words that sound alike: never offer one as a wrong answer to the other.
export const HOMOPHONES = [['see', 'sea'], ['blue', 'blew'], ['read', 'red'], ['to', 'too', 'two'], ['there', 'their'],
  ['no', 'know'], ['be', 'bee'], ['sun', 'son'], ['hear', 'here'], ['for', 'four'], ['by', 'bye', 'buy'], ['one', 'won'],
  ['night', 'knight'], ['tail', 'tale'], ['flew', 'flu'], ['meet', 'meat'], ['week', 'weak'], ['sail', 'sale']];
// Pictures that look alike: never put both in one question.
const LOOKALIKE = [['bus', 'van', 'truck', 'car'], ['boat', 'ship'], ['jet', 'rocket'], ['chick', 'bird', 'hen', 'duck'],
  ['sheep', 'goat', 'cow'], ['boy', 'girl'], ['foot', 'leg'], ['rain', 'cloud']];

// Graphemes that make the same first sound.
const SAME_SOUND = { c: 'k', k: 'k', ck: 'k', ff: 'f', ph: 'f', wh: 'w', ss: 's', ll: 'l', zz: 'z', qu: 'k' };
export const firstSound = (word) => {
  const g = segment(word)?.[0];
  return g ? SAME_SOUND[g] ?? g : null;
};

const pick = (arr, rng) => arr[Math.floor(rng() * arr.length)];
export function shuffle(arr, rng = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const sameGroup = (groups, a, b) => groups.some((g) => g.includes(a) && g.includes(b));
export const soundsAlike = (a, b) => a === b || sameGroup(HOMOPHONES, a, b);
const looksAlike = (a, b) => a === b || sameGroup(LOOKALIKE, a, b);

function distance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  }
  return d[a.length][b.length];
}

// Words he can read today. Words using the most recently taught graphemes come first, so free play reinforces them.
export function readableWords(k, recent = []) {
  const pool = [...new Set([...Object.keys(WORD_PICS), ...Object.values(EXAMPLES).flat(), ...CLUSTER_WORDS])]
    .filter((w) => !Object.values(TRICKY).flat().includes(w) && canRead(w, k));
  const fresh = (w) => (segment(w) ?? []).some((g) => recent.includes(g));
  return [...pool.filter(fresh), ...pool.filter((w) => !fresh(w))];
}
const picWords = (k, recent) => readableWords(k, recent).filter((w) => WORD_PICS[w]);
// Lean towards the front of the list (recent sounds) without always taking the same word.
const pickFront = (arr, rng) => arr[Math.floor(Math.pow(rng(), 2) * arr.length)];

// Hear a word, tap it among two look-alike words.
export function findWord(k, recent = [], rng = Math.random) {
  const pool = readableWords(k, recent);
  if (pool.length < 3) return null;
  const target = pickFront(pool, rng);
  const others = shuffle(pool.filter((w) => !soundsAlike(w, target)), rng)
    .sort((a, b) => distance(a, target) - distance(b, target)).slice(0, 2);
  return { type: 'find', say: target, choices: shuffle([target, ...others], rng), answer: target };
}

// Read a word, tap its picture.
export function matchPicture(k, recent = [], rng = Math.random) {
  const pool = picWords(k, recent);
  if (pool.length < 3) return null;
  const target = pickFront(pool, rng);
  const others = shuffle(Object.keys(WORD_PICS).filter((w) => !looksAlike(w, target)), rng).slice(0, 2);
  return { type: 'match', word: target, choices: shuffle([target, ...others], rng).map((w) => ({ value: w, emoji: WORD_PICS[w] })), answer: target };
}

// Read a short sentence, tap its picture.
const FRAMES = ['I can see a {w}.', 'Look at the {w}!', 'It is a big {w}.', 'Get the {w}.', 'The {w} is red.'];
export function sentencePicture(k, recent = [], rng = Math.random) {
  const pool = picWords(k, recent);
  if (pool.length < 3) return null;
  for (let tries = 0; tries < 20; tries++) {
    const target = pickFront(pool, rng);
    const sentence = pick(FRAMES, rng).replace('{w}', target);
    if (!canReadSentence(sentence, k)) continue;
    const others = shuffle(Object.keys(WORD_PICS).filter((w) => !looksAlike(w, target)), rng).slice(0, 2);
    return { type: 'sentence', sentence, choices: shuffle([target, ...others], rng).map((w) => ({ value: w, emoji: WORD_PICS[w] })), answer: target };
  }
  return null;
}

// Hear the word, build it from sound tiles. Tiles are silent (bare sounds are never sent to the voice).
export function buildWord(k, recent = [], rng = Math.random) {
  const pool = picWords(k, recent).filter((w) => { const s = segment(w); return s && s.length <= 4 && !s.some((g) => g.includes('-')); });
  if (!pool.length) return null;
  const word = pickFront(pool, rng);
  const tiles = segment(word);
  const spare = shuffle([...k.graphemes].filter((g) => !g.includes('-') && !tiles.includes(g)), rng).slice(0, 2);
  return { type: 'build', word, emoji: WORD_PICS[word], tiles, choices: shuffle([...tiles, ...spare], rng) };
}

// Which picture starts with this sound? Sounds are compared, not letters (c, k and ck are one sound).
export function firstSoundQuestion(k, recent = [], rng = Math.random) {
  const words = Object.keys(WORD_PICS).filter((w) => firstSound(w));
  const known = [...PHASE2, ...PHASE3, ...PHASE5].filter((g) => k.graphemes.has(g) && !g.includes('-'));
  const order = [...known.filter((g) => recent.includes(g)), ...shuffle(known.filter((g) => !recent.includes(g)), rng)];
  for (const g of order.slice(0, 12)) {
    const sound = SAME_SOUND[g] ?? g;
    // The picture's word must start with this exact spelling, so the letters on screen match what he'd write.
    const yes = words.filter((w) => segment(w)[0] === g);
    const no = words.filter((w) => firstSound(w) !== sound);
    if (!yes.length || no.length < 2) continue;
    const target = pick(yes, rng);
    const others = shuffle(no.filter((w) => !looksAlike(w, target)), rng).slice(0, 2);
    return { type: 'first', grapheme: g, choices: shuffle([target, ...others], rng).map((w) => ({ value: w, emoji: WORD_PICS[w] })), answer: target };
  }
  return null;
}

// Hear a tricky word, find it.
export function trickyWord(k, rng = Math.random) {
  const pool = [...k.tricky].filter((w) => w.length > 1);
  if (pool.length < 3) return null;
  const target = pick(pool, rng);
  const others = shuffle(pool.filter((w) => !soundsAlike(w, target)), rng).slice(0, 2);
  return { type: 'tricky', say: target, choices: shuffle([target, ...others], rng), answer: target };
}

// ---------- numbers ----------

// Quick look: a number shown as dots for a moment, then hidden. Up to 5 is seen at a glance; 6 to 10 in parts.
export function quickLook(max = 5, rng = Math.random) {
  const n = 1 + Math.floor(rng() * max);
  const near = shuffle([n - 1, n + 1, n + 2, n - 2].filter((x) => x >= 1 && x <= Math.max(max, 3)), rng).slice(0, 2);
  return { type: 'quick', n, choices: shuffle([n, ...near], rng).map(String), answer: String(n) };
}

// Count and tap: touch each one as you count, then say how many (the last number said).
const COUNT_THINGS = [['🚗', 'cars'], ['🚌', 'buses'], ['🚂', 'trains'], ['🦆', 'ducks'], ['⭐', 'stars'], ['🍎', 'apples'], ['🐟', 'fish']];
export function countAndTap(max = 10, rng = Math.random) {
  const n = 3 + Math.floor(rng() * (max - 2));
  const [emoji, plural] = pick(COUNT_THINGS, rng);
  const near = shuffle([n - 1, n + 1, n + 2].filter((x) => x >= 1), rng).slice(0, 2);
  return { type: 'count', n, emoji, plural, choices: shuffle([n, ...near], rng).map(String), answer: String(n) };
}

// Topics over the maths levels, so he can choose what to practise.
export const TOPICS = [
  { id: 'find', name: 'Find the number', emoji: '🔢', levels: ['M1a', 'M1b'] },
  { id: 'counting', name: 'Counting on and back', emoji: '🪜', levels: ['M1c', 'M1d', 'M1e'] },
  { id: 'moreless', name: 'More and less', emoji: '⚖️', levels: ['M3a', 'M4a'] },
  { id: 'adding', name: 'Adding and taking away', emoji: '➕', levels: ['M2a', 'M2b', 'M3b', 'M3c', 'M3d', 'M3e'] },
  { id: 'shapes', name: 'Shapes, patterns, places', emoji: '🔺', levels: ['M5a', 'M5b', 'M5c', 'M4b', 'M4c'] },
  { id: 'time', name: "O'clock", emoji: '🕐', levels: ['M5d'] },
];

// The level in a topic nearest his own: the highest one he has reached, or the topic's first if none.
export function topicLevel(topic, current) {
  const at = Math.max(0, levelIndex(current));
  const reached = topic.levels.filter((id) => levelIndex(id) <= at);
  return reached.length ? reached[reached.length - 1] : topic.levels[0];
}

export function topicQuestion(topic, current, rng = Math.random) {
  if (topic.id === 'shapes') {
    // These are separate skills, so mix the ones he has reached.
    const at = Math.max(0, levelIndex(current));
    const reached = topic.levels.filter((id) => levelIndex(id) <= at);
    return question(pick(reached.length ? reached : [topic.levels[0]], rng), rng);
  }
  return question(topicLevel(topic, current), rng);
}

export const ALL_LEVEL_IDS = LEVELS.map((l) => l.id);
