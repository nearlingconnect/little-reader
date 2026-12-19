// TV time: the pictures, their spoken lines and the touch gestures. Pure module.

import { shuffle } from '../scheduler.js';

// id: picture file in assets/tv. move: the "Move like it" line. hides: used in "Who's hiding?".
const item = (id, name, emoji, group, move = null) => ({
  id, name, emoji, group, move, hides: group !== 'thing',
  find: `Find the ${name}!`,
  reveal: `It's ${/^[aeiou]/.test(name) ? 'an' : 'a'} ${name}!`,
});

export const ITEMS = [
  item('dog', 'dog', '🐶', 'animal', 'Wag your tail like a dog!'),
  item('cat', 'cat', '🐱', 'animal', 'Stretch like a cat!'),
  item('cow', 'cow', '🐮', 'animal', 'Say moo like a cow!'),
  item('horse', 'horse', '🐴', 'animal', 'Gallop like a horse!'),
  item('sheep', 'sheep', '🐑', 'animal', 'Say baa like a sheep!'),
  item('duck', 'duck', '🦆', 'animal', 'Waddle like a duck!'),
  item('elephant', 'elephant', '🐘', 'animal', 'Stomp like an elephant!'),
  item('lion', 'lion', '🦁', 'animal', 'Roar like a lion!'),
  item('monkey', 'monkey', '🐵', 'animal', 'Jump about like a monkey!'),
  item('frog', 'frog', '🐸', 'animal', 'Jump like a frog!'),
  item('rabbit', 'rabbit', '🐰', 'animal', 'Hop like a rabbit!'),
  item('penguin', 'penguin', '🐧', 'animal', 'Wobble like a penguin!'),
  item('bus', 'bus', '🚌', 'vehicle'),
  item('car', 'car', '🚗', 'vehicle', 'Drive your car! Beep beep!'),
  item('train', 'train', '🚆', 'vehicle', 'Chug like a train!'),
  item('boat', 'boat', '⛵', 'vehicle', 'Row, row your boat!'),
  item('plane', 'plane', '✈️', 'vehicle', 'Fly like a plane!'),
  item('tractor', 'tractor', '🚜', 'vehicle'),
  item('digger', 'digger', '🏗️', 'vehicle', 'Dig like a digger!'),
  item('fire-engine', 'fire engine', '🚒', 'vehicle'),
  item('helicopter', 'helicopter', '🚁', 'vehicle', 'Spin like a helicopter!'),
  item('rocket', 'rocket', '🚀', 'vehicle', 'Blast off like a rocket!'),
  item('banana', 'banana', '🍌', 'thing'),
  item('apple', 'apple', '🍎', 'thing'),
  item('ball', 'ball', '⚽', 'thing'),
  item('shoe', 'shoe', '👟', 'thing'),
  item('cup', 'cup', '🥤', 'thing'),
  item('teddy', 'teddy bear', '🧸', 'thing'),
  item('umbrella', 'umbrella', '☂️', 'thing'),
  item('book', 'book', '📕', 'thing'),
];

export const HIDE_ASK = { animal: 'Who is hiding?', vehicle: 'What is hiding?' };
export const TV_FIXED = ['What shall we play?', 'All done!', 'Yes!', 'Well done!', 'Brilliant!', 'Try again!'];

// Every line TV time can say, for tools/voice-texts.mjs.
export function tvLines() {
  return [...new Set([...TV_FIXED, ...Object.values(HIDE_ASK), ...ITEMS.flatMap((i) => [i.find, i.reveal, i.move])].filter(Boolean))];
}

export function findRound(target, rng = Math.random) {
  const others = shuffle(ITEMS.filter((i) => i !== target), rng).slice(0, 3);
  return shuffle([target, ...others], rng);
}

// Start and end points of a touch. Swipes that begin at a side edge are left to the browser.
const EDGE = 30;
export function gesture(start, end, width) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  if (Math.abs(dx) < 24 && Math.abs(dy) < 24) return 'tap';
  if (start.x < EDGE || start.x > width - EDGE) return null;
  if (Math.abs(dx) >= 60 && Math.abs(dx) > Math.abs(dy)) return 'next';
  if (Math.abs(dy) >= 60) return dy < 0 ? 'again' : 'reveal';
  return null;
}
