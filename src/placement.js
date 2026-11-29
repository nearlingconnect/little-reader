// First-run placement check: where to start reading and maths. Pure module.
// Reading is judged by the parent (the app can't hear him), maths by his taps.

import { LEVELS } from './maths.js';

// Words that each test one Phase 3 sound.
export const DIGRAPH_PROBES = [
  { word: 'ship', id: 'g:sh' }, { word: 'chop', id: 'g:ch' }, { word: 'rain', id: 'g:ai' }, { word: 'night', id: 'g:igh' },
  { word: 'boat', id: 'g:oa' }, { word: 'park', id: 'g:ar' }, { word: 'moon', id: 'g:oo' }, { word: 'coin', id: 'g:oi' },
];

// Sentences at rising difficulty: Phase 3, Phase 4 (clusters), Phase 5 (alternative spellings).
export const SENTENCE_PROBES = [
  { key: 'p3', text: 'The fish is in the rain.' },
  { key: 'p4', text: 'The frog can jump in the pond.' },
  { key: 'p5', text: 'The boy came home on the blue train.' },
];
const P5_IDS = ['g:oy', 'g:a-e', 'g:o-e', 'g:ue'];

/**
 * words: { ship: true, chop: false, ... }   sentences: { p3: true, p4: false, p5: false }
 * Returns { stage, known: [item ids to mark as already known] }.
 * Never returns below R1: he already knows his letter sounds and reads simple words.
 */
export function readingPlacement(words, sentences) {
  const knownDigraphs = DIGRAPH_PROBES.filter((p) => words[p.word]).map((p) => p.id);
  const phase3 = sentences.p3 && knownDigraphs.length >= 6;
  if (!phase3) return { stage: 1, known: knownDigraphs };
  if (!sentences.p4) return { stage: 2, known: [] };
  return { stage: 3, known: sentences.p5 ? P5_IDS : [] };
}

// Maths probes in level order. He starts at the level of the first one he misses.
export const MATHS_PROBES = [
  { level: 'M1a', prompt: 'Find the number 34.', say: '34', choices: ['43', '34', '24'], answer: '34' },
  { level: 'M1b', prompt: 'Find the number 78.', say: '78', choices: ['87', '68', '78'], answer: '78' },
  { level: 'M2a', prompt: '5 cars altogether. 2 are outside. How many are in the garage?', choices: ['2', '3', '4'], answer: '3', frame: { n: 2, ghost: 3 } },
  { level: 'M3a', prompt: 'What is one more than 17?', choices: ['16', '18', '19'], answer: '18' },
  { level: 'M3b', prompt: '3 people are on the bus. 2 more get on. How many now?', choices: ['4', '5', '6'], answer: '5' },
];

export function mathsPlacement(answers) {
  // answers: { M1a: true, M1b: false, ... } in probe order
  for (const p of MATHS_PROBES) if (!answers[p.level]) return p.level;
  return 'M3c';
}

export const FIRST_LEVEL = LEVELS[0].id;
