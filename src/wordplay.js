// Word play: rhymes and "change one sound". Every word is checked against what he can read. Pure module.

import { canRead } from './phonics.js';
import { shuffle } from './scheduler.js';

export const RHYME_FAMILIES = [
  ['cat', 'hat', 'mat', 'bat', 'sat'], ['sun', 'bun', 'fun', 'run'], ['big', 'dig', 'pig', 'wig'], ['top', 'hop', 'mop', 'pop'],
  ['red', 'bed', 'fed'], ['ten', 'hen', 'pen'], ['car', 'jar', 'far', 'star'], ['rain', 'train', 'main', 'pain'],
  ['night', 'light', 'might', 'fight'], ['boat', 'coat', 'goat'], ['cake', 'lake', 'make', 'bake'], ['day', 'play', 'say', 'way'],
  ['moon', 'soon', 'spoon'], ['ring', 'sing', 'king', 'swing'],
];

export const CHAINS = [
  ['bus', 'bun', 'sun', 'sum'], ['cat', 'cot', 'hot', 'hop'], ['pin', 'pig', 'big', 'bag'], ['ship', 'shop', 'chop', 'chip'],
  ['car', 'jar', 'far'], ['boat', 'coat', 'goat'], ['fish', 'dish', 'wish'], ['night', 'light', 'fight'],
  ['rain', 'pain', 'paid', 'maid'], ['cake', 'lake', 'like', 'bike'],
];

export function rhymeQuestion(k, rng = Math.random) {
  const fams = shuffle(RHYME_FAMILIES.map((f) => f.filter((w) => canRead(w, k))).filter((f) => f.length >= 2), rng);
  if (fams.length < 3) return null;
  const [target, match] = shuffle(fams[0], rng);
  const others = [fams[1][0], fams[2][0]];
  return { type: 'rhyme', prompt: `Which word rhymes with ${target}?`, target, choices: shuffle([match, ...others], rng), answer: match };
}

export function chainQuestion(k, rng = Math.random) {
  const chains = shuffle(CHAINS.map((c) => c.filter((w) => canRead(w, k))).filter((c) => c.length >= 3), rng);
  if (!chains.length) return null;
  return { type: 'chain', prompt: 'Change one sound each time. Read each new word.', words: chains[0] };
}
