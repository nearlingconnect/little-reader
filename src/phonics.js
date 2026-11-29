// UK phonics data (Letters and Sounds order, Phases 2-5) and a decodability checker.
// Pure module: no DOM, so it runs in Node tests too.

export const PHASE2 = ['s', 'a', 't', 'p', 'i', 'n', 'm', 'd', 'g', 'o', 'c', 'k', 'ck', 'e', 'u', 'r', 'h', 'b', 'f', 'ff', 'l', 'll', 'ss'];
export const PHASE3 = ['j', 'v', 'w', 'x', 'y', 'z', 'zz', 'qu', 'ch', 'sh', 'th', 'ng', 'ai', 'ee', 'igh', 'oa', 'oo', 'ar', 'or', 'ur', 'ow', 'oi', 'ear', 'air', 'ure', 'er'];
export const PHASE5 = ['ay', 'ou', 'ie', 'ea', 'oy', 'ir', 'ue', 'aw', 'wh', 'ph', 'ew', 'oe', 'au', 'ey', 'a-e', 'e-e', 'i-e', 'o-e', 'u-e'];
// Double consonants are taught as the same sound as the single letter.
const DOUBLES = ['bb', 'dd', 'gg', 'mm', 'nn', 'pp', 'rr', 'tt'];

export const TRICKY = {
  2: ['the', 'to', 'i', 'no', 'go', 'into', 'and', 'of'],
  3: ['he', 'she', 'we', 'me', 'be', 'was', 'you', 'they', 'all', 'are', 'my', 'her'],
  4: ['said', 'have', 'like', 'so', 'do', 'some', 'come', 'were', 'there', 'little', 'one', 'when', 'out', 'what'],
  5: ['oh', 'their', 'people', 'mr', 'mrs', 'looked', 'called', 'asked', 'could'],
};

// Example words for each grapheme. Each is decodable with the sounds up to that grapheme's phase.
export const EXAMPLES = {
  s: ['sun'], a: ['am'], t: ['tap'], p: ['pig'], i: ['it'], n: ['net'], m: ['mum'], d: ['dog'], g: ['got'], o: ['on'],
  c: ['cat'], k: ['kit'], ck: ['duck'], e: ['egg'], u: ['up'], r: ['run'], h: ['hat'], b: ['bus'], f: ['fun'], ff: ['off'],
  l: ['leg'], ll: ['bell'], ss: ['kiss'],
  j: ['jam', 'jet', 'jog'], v: ['van', 'vet'], w: ['wet', 'win', 'web'], x: ['box', 'fox', 'six'],
  y: ['yes', 'yell'], z: ['zip', 'zap'], zz: ['buzz', 'fizz'], qu: ['quick', 'quiz', 'quack'],
  ch: ['chip', 'chop', 'much'], sh: ['ship', 'shop', 'fish'], th: ['then', 'them', 'moth'],
  ng: ['ring', 'song', 'king'], ai: ['rain', 'wait', 'tail'], ee: ['see', 'feet', 'jeep'],
  igh: ['high', 'night', 'light'], oa: ['boat', 'road', 'coat'], oo: ['zoom', 'moon', 'look'],
  ar: ['car', 'park', 'farm'], or: ['for', 'fork', 'horn'], ur: ['turn', 'fur', 'surf'],
  ow: ['down', 'town', 'cow'], oi: ['coin', 'oil', 'boil'], ear: ['ear', 'near', 'hear'],
  air: ['air', 'hair', 'fair'], ure: ['sure', 'pure'], er: ['her', 'letter', 'digger'],
  ay: ['day', 'play', 'tray'], ou: ['loud', 'cloud', 'shout'], ie: ['tie', 'pie'],
  ea: ['sea', 'eat', 'read'], oy: ['boy', 'toy', 'joy'], ir: ['bird', 'girl', 'first'],
  ue: ['blue', 'glue', 'true'], aw: ['saw', 'paw', 'draw'], wh: ['wheel', 'which', 'whip'],
  ph: ['phone', 'dolphin'], ew: ['new', 'few', 'flew'], oe: ['toe', 'foe'], au: ['haul', 'launch'],
  ey: ['key', 'monkey', 'money'], 'a-e': ['cake', 'game', 'made'], 'e-e': ['these', 'theme'],
  'i-e': ['bike', 'slide', 'time'], 'o-e': ['home', 'bone', 'rope'], 'u-e': ['tube', 'cube', 'huge'],
};

// Phase 4 practice words: adjacent consonants, plus longer words read by syllable.
export const CLUSTER_WORDS = ['crab', 'truck', 'stop', 'lunch', 'frog', 'jump', 'swim', 'sand', 'help', 'drink',
  'plant', 'twin', 'spin', 'milk', 'tent', 'lamp', 'black', 'green', 'train', 'clock', 'flag', 'slug', 'crash', 'splash'];

const ALL_TRICKY = new Set(Object.values(TRICKY).flat());
const PHASE_OF = new Map();
for (const g of PHASE2) PHASE_OF.set(g, 2);
for (const g of DOUBLES) PHASE_OF.set(g, 2);
for (const g of PHASE3) PHASE_OF.set(g, 3);
for (const g of PHASE5) PHASE_OF.set(g, 5);

const LETTER_GRAPHEMES = [...PHASE_OF.keys()].filter((g) => !g.includes('-')).sort((a, b) => b.length - a.length);
const VOWELS = new Set(['a', 'e', 'i', 'o', 'u']);
const CONSONANT_GRAPHEMES = new Set([
  ...'bcdfghjklmnpqrstvwxz'.split(''), 'ck', 'ff', 'll', 'ss', 'zz', 'qu', 'ch', 'sh', 'th', 'ng', 'wh', 'ph', ...DOUBLES,
]);

export function phaseOf(grapheme) {
  return PHASE_OF.get(grapheme) ?? null;
}

// Clean one word: lower case, strip punctuation and a possessive 's.
export function normaliseWord(raw) {
  return raw.toLowerCase().replace(/[’']s$/, '').replace(/[^a-z]/g, '');
}

export function tokenise(sentence) {
  return sentence.split(/[\s\-]+/).map(normaliseWord).filter(Boolean);
}

// Split a word into graphemes, longest match first, with split digraphs (a-e, i-e ...) at the word end.
// Returns null if some letters can't be matched.
export function segment(word) {
  const w = normaliseWord(word);
  const out = [];
  let i = 0;
  while (i < w.length) {
    const c = w[i];
    // Split digraph: vowel + one consonant + final e (optionally + s or d), e.g. cake, bikes, liked.
    // r, w, x and y never split a digraph here (sure, fire and more read as ure, ir, or + e).
    if (VOWELS.has(c) && i + 2 < w.length && !VOWELS.has(w[i + 1]) && !'rwxy'.includes(w[i + 1]) && w[i + 2] === 'e') {
      const rest = w.slice(i + 3);
      const prevIsVowel = i > 0 && VOWELS.has(w[i - 1]);
      if ((rest === '' || rest === 's' || rest === 'd') && !prevIsVowel) {
        out.push(`${c}-e`, w[i + 1]);
        if (rest) out.push(rest);
        i = w.length;
        break;
      }
    }
    const g = LETTER_GRAPHEMES.find((cand) => w.startsWith(cand, i));
    if (!g) return null;
    out.push(g);
    i += g.length;
  }
  return out;
}

export function hasCluster(graphemes) {
  for (let i = 1; i < graphemes.length; i++) {
    if (CONSONANT_GRAPHEMES.has(graphemes[i - 1]) && CONSONANT_GRAPHEMES.has(graphemes[i])) return true;
  }
  return false;
}

// The lowest phase at which a word becomes decodable (4 = needs adjacent consonants).
export function wordPhase(word) {
  const segs = segment(word);
  if (!segs) return null;
  let p = Math.max(...segs.map((g) => PHASE_OF.get(g)));
  if (hasCluster(segs) && p < 4) p = 4;
  return p;
}

// Reading stages used by the app. Phase 2 is assumed known (he already knows his letter sounds).
// R1 = Phase 3, R2 = Phase 4, R3 = Phase 5, R4 = all taught (review and longer stories).
export const STAGES = [
  { id: 1, name: 'R1: two- and three-letter sounds', phase: 3 },
  { id: 2, name: 'R2: consonant clusters and longer words', phase: 4 },
  { id: 3, name: 'R3: alternative spellings', phase: 5 },
  { id: 4, name: 'R4: all sounds taught, reading for fluency', phase: 6 },
];

// The ordered teaching queue for a stage: item ids like "g:sh", "t:said", "w:crab".
export function stageQueue(stage) {
  if (stage === 1) return [...interleave(PHASE3.map((g) => `g:${g}`), TRICKY[3].map((t) => `t:${t}`), 3)];
  if (stage === 2) return [...interleave(CLUSTER_WORDS.map((w) => `w:${w}`), TRICKY[4].map((t) => `t:${t}`), 2)];
  if (stage === 3) return [...interleave(PHASE5.map((g) => `g:${g}`), TRICKY[5].map((t) => `t:${t}`), 3)];
  return [];
}

function* interleave(main, extra, every) {
  let e = 0;
  for (let i = 0; i < main.length; i++) {
    yield main[i];
    if ((i + 1) % every === 0 && e < extra.length) yield extra[e++];
  }
  while (e < extra.length) yield extra[e++];
}

// Everything already known on entering a stage (all earlier stages, fully).
function baseKnowledge(stage) {
  const graphemes = new Set([...PHASE2, ...DOUBLES]);
  const tricky = new Set(TRICKY[2]);
  if (stage >= 2) { PHASE3.forEach((g) => graphemes.add(g)); TRICKY[3].forEach((t) => tricky.add(t)); }
  if (stage >= 3) TRICKY[4].forEach((t) => tricky.add(t));
  if (stage >= 4) { PHASE5.forEach((g) => graphemes.add(g)); TRICKY[5].forEach((t) => tricky.add(t)); }
  return { graphemes, tricky, clusters: stage >= 2 };
}

// What he can read now: the base for his stage plus the items introduced so far in it.
// `introduced` is an iterable of item ids. `sight` is words he reads by sight (names, his vehicles).
export function knowledge(stage, introduced = [], sight = []) {
  const k = baseKnowledge(stage);
  for (const id of introduced) {
    const [kind, val] = [id.slice(0, 1), id.slice(2)];
    if (kind === 'g') k.graphemes.add(val);
    if (kind === 't') k.tricky.add(val);
  }
  k.sight = new Set();
  for (const s of sight) for (const t of tokenise(s)) k.sight.add(t);
  return k;
}

export function canRead(word, k) {
  const w = normaliseWord(word);
  if (!w) return true;
  if (k.sight?.has(w) || k.tricky.has(w)) return true;
  // A tricky word that happens to sound out (said = s-ai-d) still needs teaching as a tricky word.
  if (ALL_TRICKY.has(w)) return false;
  const segs = segment(w);
  if (!segs) return false;
  if (!segs.every((g) => k.graphemes.has(g))) return false;
  if (hasCluster(segs) && !k.clusters) return false;
  return true;
}

export function canReadSentence(sentence, k) {
  return tokenise(sentence).every((w) => canRead(w, k));
}

export function unreadableWords(sentence, k) {
  return tokenise(sentence).filter((w) => !canRead(w, k));
}

// A short label for an item id, for cards and the parent's progress view.
export function itemLabel(id) {
  const val = id.slice(2);
  return val;
}

export function itemKind(id) {
  return { g: 'sound', t: 'tricky word', w: 'word' }[id[0]] ?? 'item';
}
