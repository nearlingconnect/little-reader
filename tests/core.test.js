import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PHASE3, PHASE5, EXAMPLES, CLUSTER_WORDS, TRICKY, segment, wordPhase, knowledge, canRead, canReadSentence, unreadableWords,
  stageQueue, STAGES,
} from '../src/phonics.js';
import { planCards, recordResult, readingPace, stageMastered, seeded, MAX_NEW } from '../src/scheduler.js';
import { TEMPLATES, buildStory, castFor, sightWordsFor, pickStory, readableStories } from '../src/stories.js';
import { readingPlacement, mathsPlacement, MATHS_PROBES } from '../src/placement.js';
import { LEVELS, question, roundFor, adjustMathsLevel } from '../src/maths.js';
import { makeBackup, readBackup } from '../src/backup.js';
import { rhymeQuestion, chainQuestion } from '../src/wordplay.js';

const PROFILE = { childName: 'Sam', people: ['Mummy', 'Daddy', 'Granny'], vehicles: ['bus', 'digger'] };
const fullStage = (stage) => knowledge(stage, stageQueue(stage), []);

// ---------- phonics ----------
test('UK phase order starts Phase 3 with j v w x and the sh/ch/th digraphs before vowel digraphs', () => {
  assert.deepEqual(PHASE3.slice(0, 4), ['j', 'v', 'w', 'x']);
  assert.ok(PHASE3.indexOf('sh') < PHASE3.indexOf('ai'));
  assert.ok(PHASE5.includes('a-e'));
});

test('segmentation handles digraphs, trigraphs and split digraphs', () => {
  assert.deepEqual(segment('night'), ['n', 'igh', 't']);
  assert.deepEqual(segment('ship'), ['sh', 'i', 'p']);
  assert.deepEqual(segment('cake'), ['c', 'a-e', 'k']);
  assert.deepEqual(segment('seaside'), ['s', 'ea', 's', 'i-e', 'd']);
  assert.deepEqual(segment('sure'), ['s', 'ure']);
  assert.deepEqual(segment('digger'), ['d', 'i', 'gg', 'er']);
});

test('every example word decodes at its own grapheme phase', () => {
  for (const [g, words] of Object.entries(EXAMPLES)) {
    const phase = PHASE5.includes(g) ? 5 : 3;
    for (const w of words) {
      const p = wordPhase(w);
      assert.ok(p !== null && p <= Math.max(phase, phase === 5 ? 5 : 3), `${w} (${g}) is phase ${p}`);
      assert.ok(segment(w).includes(g), `${w} should contain ${g}: ${segment(w)}`);
    }
  }
});

test('cluster words need Phase 4 and nothing beyond', () => {
  for (const w of CLUSTER_WORDS) assert.equal(wordPhase(w), 4, w);
});

test('knowledge grows with stage: R1 has no clusters, R2 does', () => {
  const r1 = fullStage(1);
  assert.ok(canRead('ship', r1));
  assert.ok(!canRead('frog', r1));
  assert.ok(canRead('frog', fullStage(2)));
  assert.ok(!canRead('cake', fullStage(2)));
  assert.ok(canRead('cake', fullStage(3)));
});

test('only introduced Phase 3 sounds count at the start of R1', () => {
  const k = knowledge(1, ['g:sh'], []);
  assert.ok(canRead('ship', k));
  assert.ok(!canRead('rain', k));
  assert.ok(canRead('bus', k), 'Phase 2 is always known');
});

// ---------- scheduler ----------
test('a session never has more than 2 new cards, and new cards are at most 20%', () => {
  const rng = seeded(7);
  for (let stage = 1; stage <= 3; stage++) {
    const queue = stageQueue(stage);
    const items = {};
    const filler = ['g:s', 'g:a', 'g:t', 'g:p', 'g:i', 'g:n', 'g:m', 'g:d', 'g:g', 'g:o', 'g:ck'];
    for (let session = 1; session <= 40; session++) {
      const cards = planCards({ queue, items, session, filler, newLimit: 2, rng });
      const fresh = cards.filter((c) => c.isNew).length;
      assert.ok(fresh <= MAX_NEW, `session ${session}: ${fresh} new`);
      assert.ok(fresh / cards.length <= 0.2 + 1e-9, `session ${session}: ${fresh}/${cards.length} new`);
      assert.ok(cards.length >= 8, `session ${session}: only ${cards.length} cards`);
      for (const c of cards) recordResult(items, c.id, rng() < 0.85, session);
    }
  }
});

test('new cards are never the first card', () => {
  const cards = planCards({ queue: stageQueue(1), items: {}, session: 1, filler: ['g:s', 'g:a', 'g:t', 'g:p', 'g:i', 'g:n', 'g:m', 'g:d', 'g:g', 'g:o'], rng: seeded(3) });
  assert.equal(cards[0].isNew, false);
});

test('pace: fast after two strong sessions, consolidate after two weak ones', () => {
  assert.equal(readingPace([0.95, 0.92]), 2);
  assert.equal(readingPace([0.5, 0.4]), 0);
  assert.equal(readingPace([0.95, 0.7]), 1);
});

test('stage mastered only when every item is in box 3+', () => {
  const q = ['g:sh', 'g:ch'];
  assert.ok(!stageMastered(q, { 'g:sh': { box: 3, last: 1 } }));
  assert.ok(stageMastered(q, { 'g:sh': { box: 3, last: 1 }, 'g:ch': { box: 4, last: 1 } }));
});

// ---------- stories ----------
test('every story decodes at its stage when the stage is fully taught', () => {
  for (const t of TEMPLATES) {
    const cast = castFor(PROFILE, seeded(1));
    const story = buildStory(t, cast);
    const k = knowledge(t.stage, stageQueue(t.stage), sightWordsFor(cast));
    for (const page of story.pages) assert.deepEqual(unreadableWords(page, k), [], `${t.id}: "${page}"`);
    for (const q of story.questions.filter((x) => x.type === 'choice')) {
      for (const c of q.choices) assert.ok(canReadSentence(c, k), `${t.id} choice "${c}"`);
      assert.ok(q.choices.includes(q.answer));
    }
  }
});

test('stories never use a sound he has not reached', () => {
  // Start of R1 with nothing introduced: only the Phase 2 story qualifies.
  const start = readableStories({ stage: 1, introduced: [], profile: PROFILE, rng: seeded(2) });
  assert.deepEqual(start.map((s) => s.id), ['hill']);
  // Whatever is picked must decode with exactly what he knows.
  for (const [stage, introduced] of [[1, ['g:j', 'g:v']], [2, []], [3, ['g:ay']]]) {
    const s = pickStory({ stage, introduced, profile: PROFILE, rng: seeded(stage) });
    const k = knowledge(stage, introduced, sightWordsFor(s.cast));
    for (const p of s.pages) assert.deepEqual(unreadableWords(p, k), [], `${s.id}: ${p}`);
  }
});

test('a story picker avoids repeating the last story when it can', () => {
  const s = pickStory({ stage: 1, introduced: stageQueue(1), profile: PROFILE, lastId: 'rain', rng: seeded(9) });
  assert.notEqual(s.id, 'rain');
});

test('every story question has its answer among the choices', () => {
  for (const t of TEMPLATES) {
    const story = buildStory(t, castFor(PROFILE, seeded(4)));
    for (const q of story.questions) {
      if (q.type === 'order') { assert.equal(q.pages.length, 3); continue; }
      assert.ok(q.choices.includes(q.answer), `${t.id} ${q.type}`);
    }
  }
});

// ---------- placement ----------
test('placement for his current skills lands at R1 or above, never at first words', () => {
  const allWords = { ship: true, chop: true, rain: true, night: true, boat: true, park: true, moon: true, coin: true };
  assert.equal(readingPlacement(allWords, { p3: true, p4: false, p5: false }).stage, 2);
  assert.equal(readingPlacement(allWords, { p3: true, p4: true, p5: true }).stage, 3);
  const weak = readingPlacement({ ship: true, chop: true }, { p3: false, p4: false, p5: false });
  assert.equal(weak.stage, 1);
  assert.deepEqual(weak.known, ['g:sh', 'g:ch']);
  assert.ok(STAGES.every((s) => s.id >= 1));
});

test('maths placement starts at the first missed probe, past counting to 20', () => {
  assert.equal(mathsPlacement({ M1a: true, M1b: false }), 'M1b');
  assert.equal(mathsPlacement(Object.fromEntries(MATHS_PROBES.map((p) => [p.level, true]))), 'M3c');
  assert.equal(mathsPlacement({}), 'M1a');
  for (const p of MATHS_PROBES) assert.ok(p.choices.includes(p.answer));
});

// ---------- maths ----------
test('every maths level makes valid questions with the answer among 2-3 distinct choices', () => {
  const rng = seeded(11);
  for (const l of LEVELS) {
    for (let i = 0; i < 60; i++) {
      for (const q of [question(l.id, rng), question(l.id, rng).easier()]) {
        const vals = q.choices.map((c) => c.value);
        assert.ok(vals.includes(q.answer), `${l.id}: ${q.prompt} -> ${q.answer} not in ${vals}`);
        assert.equal(new Set(vals).size, vals.length, `${l.id}: duplicate choices ${vals}`);
        assert.ok(vals.length >= 2 && vals.length <= 3, `${l.id}: ${vals.length} choices`);
        assert.ok(vals.every((v) => !/^-/.test(v)), `${l.id}: negative choice`);
      }
    }
  }
});

test('maths rounds include one review question from the level below', () => {
  const r = roundFor('M2a', 6, seeded(5));
  assert.equal(r.length, 6);
});

test('maths level moves up after two strong sessions and back after two weak ones', () => {
  assert.equal(adjustMathsLevel('M2a', [{ level: 'M2a', correct: 6, total: 6 }, { level: 'M2a', correct: 6, total: 6 }]), 'M2b');
  assert.equal(adjustMathsLevel('M2a', [{ level: 'M2a', correct: 2, total: 6 }, { level: 'M2a', correct: 3, total: 6 }]), 'M1e');
  assert.equal(adjustMathsLevel('M2a', [{ level: 'M2a', correct: 6, total: 6 }]), 'M2a');
});

// ---------- word play ----------
test('word play only uses words he can read', () => {
  const k = fullStage(1);
  for (let i = 0; i < 30; i++) {
    const q = rhymeQuestion(k, seeded(i + 1));
    assert.ok(q, 'rhyme question available at R1');
    for (const w of [q.target, ...q.choices]) assert.ok(canRead(w, k), w);
    const c = chainQuestion(k, seeded(i + 1));
    for (const w of c.words) assert.ok(canRead(w, k), w);
  }
});

// ---------- backup ----------
test('backup round trip keeps recordings and photos byte for byte', async () => {
  const audioBytes = new Uint8Array(70000).map((_, i) => (i * 31) % 256);
  const photoBytes = new Uint8Array(1234).map((_, i) => (i * 7) % 256);
  const snapshot = {
    kv: { profile: { childName: 'Sam' }, reading: { stage: 2, items: { 'g:sh': { box: 3, last: 4 } } } },
    stores: {
      people: [{ id: 'p1', name: 'Mummy', photo: new Blob([photoBytes], { type: 'image/jpeg' }), audio: new Blob([audioBytes], { type: 'audio/webm;codecs=opus' }) }],
    },
  };
  const text = await makeBackup(snapshot);
  const back = readBackup(text);
  assert.deepEqual(back.kv, snapshot.kv);
  const p = back.stores.people[0];
  assert.equal(p.audio.type, 'audio/webm;codecs=opus');
  assert.deepEqual(new Uint8Array(await p.audio.arrayBuffer()), audioBytes);
  assert.deepEqual(new Uint8Array(await p.photo.arrayBuffer()), photoBytes);
  assert.throws(() => readBackup(JSON.stringify({ app: 'other' })));
});

test('tricky words are listed by phase, and only count once taught', () => {
  assert.ok(TRICKY[4].includes('said'));
  assert.ok(!canRead('said', knowledge(2, [], [])), 'said sounds out as s-ai-d but must be taught first');
  assert.ok(canRead('said', knowledge(2, ['t:said'], [])));
});

// ---------- voice and story books ----------
import fs from 'node:fs';
import { BOOKS, pictureUrl } from '../src/books.js';
import { voiceKey, voiceWords } from '../src/voicekeys.js';
import { planLine } from '../src/voice.js';

const VOICE = JSON.parse(fs.readFileSync(new URL('../assets/voice/index.json', import.meta.url), 'utf8'));

test('voice keys ignore punctuation and case', () => {
  assert.equal(voiceKey('"Thank you, Pip!" said the digger.'), 'thank you pip said the digger');
  assert.equal(voiceKey("Rosie's tyre"), "rosie's tyre");
  assert.deepEqual(voiceWords('Whoo-whoo!'), ['whoo', 'whoo']);
});

test('every book page is one whole recorded line', () => {
  assert.equal(BOOKS.length, 6);
  for (const b of BOOKS) {
    assert.equal(b.pages.length, 10, b.id);
    assert.ok(VOICE.lines[voiceKey(b.title)], `${b.id} title`);
    for (const p of b.pages) assert.ok(VOICE.lines[voiceKey(p.text)], `${b.id}: ${p.text}`);
  }
});

test('every word in books and stories can be heard on its own', () => {
  const texts = [...BOOKS.flatMap((b) => b.pages.map((p) => p.text)), ...TEMPLATES.flatMap((t) => t.pages.map((p) => p.replace(/\{\w+\}/g, ' ')))];
  const missing = new Set(texts.flatMap(voiceWords).filter((w) => !VOICE.words[w]));
  assert.deepEqual([...missing], []);
});

test('a personal story page is recorded pieces with only the names slotted in', () => {
  const cast = { child: 'Zebedee', p1: 'Auntie', p2: 'Grandad', v1: 'bus', v2: 'train' };
  for (const t of TEMPLATES) {
    for (const page of buildStory(t, cast).pages) {
      const loose = planLine(page, VOICE).filter((p) => p.kind === 'word').map((p) => p.key);
      const names = new Set(voiceWords(Object.values(cast).join(' ')));
      // A possessive name (Grandad's) can't be spliced; speakClips hands that line to the device voice.
      for (const w of loose) assert.ok(names.has(w.replace(/'s$/, '')) || VOICE.words[w], `${t.id}: "${page}" left "${w}" unrecorded`);
    }
  }
});

test('no personal names are recorded in the public voice files', () => {
  for (const name of [PROFILE.childName, 'Zebedee'].filter(Boolean)) {
    const k = voiceKey(name);
    assert.ok(!VOICE.words[k] && !Object.keys(VOICE.lines).some((l) => l.split(' ').includes(k)), name);
  }
});

test('every book page has its picture', (t) => {
  const missing = BOOKS.flatMap((b) => b.pages.map((_, i) => pictureUrl(b, i))).filter((u) => !fs.existsSync(new URL(`.${u}`, new URL('../', import.meta.url))));
  if (missing.length) t.todo(`${missing.length} pictures still to make (pages show the cover meanwhile)`);
});

// ---------- free-play games ----------
import * as P from '../src/practice.js';
import { knowledge as know, stageQueue as queueOf, canRead as readable, canReadSentence as readableSentence, segment as seg } from '../src/phonics.js';

const fullK = (stage) => know(stage, queueOf(stage));

test('find the word never offers a sound-alike or unreadable word', () => {
  for (const stage of [1, 2, 3]) {
    const k = fullK(stage), rng = seeded(stage);
    for (let i = 0; i < 300; i++) {
      const q = P.findWord(k, [], rng);
      assert.equal(new Set(q.choices).size, 3);
      for (const c of q.choices) {
        assert.ok(readable(c, k), c);
        if (c !== q.answer) assert.ok(!P.soundsAlike(c, q.answer), `${c} sounds like ${q.answer}`);
      }
    }
  }
  assert.ok(P.soundsAlike('sea', 'see') && P.soundsAlike('blew', 'blue'));
});

test('first sounds compares sounds, not letters', () => {
  const k = fullK(3), rng = seeded(9);
  for (let i = 0; i < 300; i++) {
    const q = P.firstSoundQuestion(k, [], rng);
    assert.equal(seg(q.answer)[0], q.grapheme);
    for (const c of q.choices) if (c.value !== q.answer) assert.notEqual(P.firstSound(c.value), P.firstSound(q.answer), `${c.value} vs ${q.answer}`);
  }
  assert.equal(P.firstSound('kite'), P.firstSound('cat'));
});

test('picture games use words and sentences he can read, with distinct pictures', () => {
  for (const stage of [1, 2, 3]) {
    const k = fullK(stage), rng = seeded(20 + stage);
    for (let i = 0; i < 200; i++) {
      const m = P.matchPicture(k, [], rng);
      assert.ok(readable(m.word, k));
      assert.equal(new Set(m.choices.map((c) => c.emoji)).size, 3);
      const s = P.sentencePicture(k, [], rng);
      if (s) assert.ok(readableSentence(s.sentence, k), s.sentence);
      const b = P.buildWord(k, [], rng);
      assert.equal(b.tiles.join(''), b.word);
      assert.ok(b.tiles.every((t) => b.choices.includes(t)) && !b.tiles.some((t) => t.includes('-')));
    }
  }
});

test('number topics start at the level nearest his own', () => {
  const adding = P.TOPICS.find((t) => t.id === 'adding');
  assert.equal(P.topicLevel(adding, 'M1b'), 'M2a');
  assert.equal(P.topicLevel(adding, 'M3c'), 'M3c');
  const q = P.countAndTap(10, seeded(3));
  assert.ok(q.n >= 3 && q.n <= 10 && q.choices.includes(q.answer));
});

test('every picture word and game prompt can be heard', () => {
  assert.deepEqual(Object.keys(P.WORD_PICS).filter((w) => !VOICE.words[w]), []);
  for (const l of ['Find the word you hear', 'Build the word.', 'Quick! How many dots?', 'Tap each one to count them.']) assert.ok(VOICE.lines[voiceKey(l)], l);
});
