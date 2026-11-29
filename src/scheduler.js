// Leitner-box scheduling for reading cards (sounds, tricky words, cluster words). Pure module.
// Box 1 = just learned or missed, box 5 = solid. Higher boxes come back less often.

export const INTERVAL = { 1: 1, 2: 2, 3: 3, 4: 5, 5: 8 }; // sessions until due again
export const MAX_NEW = 2;
export const NEW_SHARE = 0.2; // at most 20% of cards are new, so about 80% are known

export function introducedIds(queue, items) {
  return queue.filter((id) => items[id]);
}

export function isDue(item, session) {
  return session - item.last >= INTERVAL[item.box];
}

/**
 * Pick the cards for one session.
 * queue: ordered ids for his stage. items: { id: {box, last} } for introduced items.
 * filler: known ids from earlier stages, used when he has few items so far.
 * newLimit: 0, 1 or 2, from his recent accuracy (see readingPace).
 */
export function planCards({ queue, items, session, n = 10, newLimit = MAX_NEW, filler = [], rng = Math.random }) {
  const introduced = introducedIds(queue, items);
  const due = introduced.filter((id) => isDue(items[id], session)).sort((a, b) => items[a].box - items[b].box);
  const notDue = introduced.filter((id) => !isDue(items[id], session)).sort((a, b) => items[a].last - items[b].last);
  const fill = shuffle(filler.filter((id) => !queue.includes(id)), rng);
  const knownPool = [...due, ...notDue, ...fill];

  const remaining = queue.filter((id) => !items[id]);
  const cap = Math.min(newLimit, MAX_NEW, Math.floor(n * NEW_SHARE), remaining.length);
  const knownCount = Math.min(n - cap, knownPool.length);
  // Keep the new share at or under 20% even if the known pool is short.
  const newCount = Math.min(cap, Math.floor(knownCount / 4)); // new <= known/4  <=>  new <= 20% of all
  const known = knownPool.slice(0, knownCount);
  const fresh = remaining.slice(0, newCount);

  const cards = shuffle(known, rng).map((id) => ({ id, isNew: false }));
  // New cards go after a couple of easy ones, never first.
  fresh.forEach((id, i) => cards.splice(Math.min(cards.length, 2 + i * 3), 0, { id, isNew: true }));
  return cards;
}

export function recordResult(items, id, correct, session) {
  const it = items[id] ?? { box: 1, last: session };
  const box = correct ? Math.min(5, it.box + 1) : 1;
  items[id] = { box, last: session };
  return items;
}

// New items allowed next session, from the last two sessions' reading accuracy (0..1).
export function readingPace(history) {
  const last = history.slice(-2);
  if (last.length === 2 && last.every((a) => a >= 0.9)) return 2;
  if (last.length === 2 && last.every((a) => a < 0.6)) return 0;
  return 1;
}

// He moves to the next reading stage once every item in this stage is in box 3 or higher.
export function stageMastered(queue, items) {
  return queue.length > 0 && queue.every((id) => items[id] && items[id].box >= 3);
}

export function shuffle(arr, rng = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Small seeded random generator so tests are repeatable.
export function seeded(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
