// Grown-ups area: setup, progress and levels, printables, backup.

import { h, show, speak, blobUrl, toast } from '../ui.js';
import { kvSet, put, remove, newId, snapshot, restore, isProtected, protectStorage } from '../db.js';
import { resizePhoto, startRecording, recordingType } from '../media.js';
import { makeBackup, readBackup } from '../backup.js';
import { STAGES, itemKind, stageQueue } from '../phonics.js';
import { LEVELS } from '../maths.js';
import { vehicleSvg, kindForWord, COLOURS } from '../art.js';
import { printables } from './printables.js';

const COLLECTION_INFO = {
  people: { title: 'Family and friends', one: 'person', placeholder: 'e.g. Mummy, Daddy, Granny', say: 'Record yourself saying the name.' },
  vehicles: { title: 'His vehicles', one: 'vehicle', placeholder: 'e.g. bus, digger, fire engine', say: 'Record yourself saying the word.' },
  words: { title: 'His words', one: 'word', placeholder: 'any word he loves, e.g. dinosaur', say: 'Record yourself saying the word.' },
  songs: { title: 'Songs', one: 'song', placeholder: 'e.g. Wheels on the Bus', say: 'Record yourself singing it.' },
};

export function parentHome(app) {
  const st = app.state;
  const status = h('p', { class: 'storage' }, 'Checking storage…');
  isProtected().then(async (p) => {
    if (!p) p = await protectStorage();
    status.textContent = p ? 'Storage: Protected ✓' : 'Storage: Not protected yet. Install the app to the home screen, open it from there, then check again.';
    status.classList.toggle('warn', !p);
  });
  const days = st.lastBackup ? Math.floor((Date.now() - new Date(st.lastBackup)) / 864e5) : null;
  const backupNote = days === null ? 'No backup saved yet.' : `Last backup: ${days === 0 ? 'today' : `${days} day${days === 1 ? '' : 's'} ago`}.`;

  const tile = (label, sub, onclick) => h('button', { class: 'tile', onclick }, h('strong', {}, label), h('span', {}, sub));
  show(h('div', { class: 'stage parent-page' },
    h('div', { class: 'parent-top' }, h('h1', {}, 'Grown-ups'), h('button', { class: 'btn soft', onclick: () => app.home() }, '← Back to play')),
    status,
    h('p', { class: (days === null || days > 30) ? 'storage warn' : 'storage' }, backupNote),
    h('div', { class: 'tiles' },
      tile('About him', st.profile.childName || 'Name and photo', () => aboutChild(app)),
      tile('Family and friends', `${st.people.length} added`, () => collection(app, 'people')),
      tile('His vehicles', `${st.vehicles.length} added`, () => collection(app, 'vehicles')),
      tile('His words', `${st.words.length} added`, () => collection(app, 'words')),
      tile('Songs', `${st.songs.length} recorded`, () => collection(app, 'songs')),
      tile('Progress and levels', `${STAGES.find((s) => s.id === st.reading.stage).name.split(':')[0]} · ${st.maths.level}`, () => progress(app)),
      tile('Placement check', st.placementDone ? 'Run it again' : 'Not done yet', () => app.placement()),
      tile('Printables', 'Story books, cards, number grid', () => printables(app)),
      tile('Backup', 'Save or restore everything', () => backup(app)))));
}

function back(app) {
  return h('button', { class: 'btn soft', onclick: () => parentHome(app) }, '← Grown-ups');
}

// ---------- recording + photo widgets ----------

function photoPicker(current, onChange) {
  const preview = h('div', { class: 'thumb big' }, current ? h('img', { src: blobUrl(current), alt: '' }) : '📷');
  const input = h('input', { type: 'file', accept: 'image/*', class: 'hidden-input', onchange: async () => {
    const f = input.files[0];
    if (!f) return;
    const blob = await resizePhoto(f);
    preview.replaceChildren(h('img', { src: blobUrl(blob), alt: '' }));
    onChange(blob);
  } });
  return h('div', { class: 'field' }, h('label', {}, 'Photo'), h('div', { class: 'row-gap' }, preview,
    h('button', { class: 'btn soft', type: 'button', onclick: () => input.click() }, current ? 'Change photo' : 'Add photo'), input));
}

function recorder(current, onChange, hint) {
  let rec = null;
  let audio = current;
  const play = h('button', { class: 'btn soft', type: 'button', disabled: !audio, onclick: () => speak('', { audio }) }, '▶ Play');
  const btn = h('button', { class: 'btn rec', type: 'button', onclick: async () => {
    if (!rec) {
      try {
        rec = await startRecording();
      } catch (e) {
        toast('The microphone is blocked. Allow it in Chrome settings for this app.');
        return;
      }
      btn.textContent = '■ Stop';
      btn.classList.add('on');
    } else {
      audio = await rec.stop();
      rec = null;
      btn.textContent = '● Record again';
      btn.classList.remove('on');
      play.disabled = false;
      onChange(audio);
    }
  } }, audio ? '● Record again' : '● Record');
  if (recordingType() === null) btn.disabled = true;
  return h('div', { class: 'field' }, h('label', {}, 'Your voice'), h('p', { class: 'hint' }, hint), h('div', { class: 'row-gap' }, btn, play));
}

// ---------- about him ----------

function aboutChild(app) {
  const st = app.state;
  const draft = { ...st.profile };
  const name = h('input', { class: 'text', value: draft.childName, placeholder: 'His name', autocomplete: 'off' });
  show(h('div', { class: 'stage parent-page' },
    h('div', { class: 'parent-top' }, h('h1', {}, 'About him'), back(app)),
    h('div', { class: 'field' }, h('label', {}, 'His name (as he reads it)'), name),
    photoPicker(draft.photo, (b) => (draft.photo = b)),
    recorder(draft.audio, (b) => (draft.audio = b), 'Record yourself saying his name.'),
    h('button', { class: 'btn big go', onclick: async () => {
      draft.childName = name.value.trim();
      st.profile = draft;
      await kvSet('profile', draft);
      app.refresh();
      toast('Saved');
      parentHome(app);
    } }, 'Save')));
}

// ---------- family, vehicles, words, songs ----------

function collection(app, store) {
  const info = COLLECTION_INFO[store];
  const items = app.state[store];
  const rows = items.map((r) => h('div', { class: 'list-row' },
    h('div', { class: 'thumb' }, r.photo ? h('img', { src: blobUrl(r.photo), alt: '' }) : store === 'vehicles' ? h('span', { html: vehicleSvg(kindForWord(r.name), r.colour || 'red', 60) }) : '•'),
    h('div', { class: 'grow' }, h('strong', {}, r.name), r.audio ? h('span', { class: 'hint' }, ' 🎤 recorded') : null),
    r.audio ? h('button', { class: 'btn soft small', onclick: () => speak('', { audio: r.audio }) }, '▶') : null,
    h('button', { class: 'btn soft small', onclick: () => editItem(app, store, r) }, 'Edit'),
    h('button', { class: 'btn soft small danger', onclick: (e) => confirmDelete(e.currentTarget, async () => {
      await remove(store, r.id);
      app.state[store] = app.state[store].filter((x) => x.id !== r.id);
      app.refresh();
      collection(app, store);
    }) }, 'Delete')));
  show(h('div', { class: 'stage parent-page' },
    h('div', { class: 'parent-top' }, h('h1', {}, info.title), back(app)),
    store === 'people' ? h('p', { class: 'hint' }, 'Use the names he uses, exactly as he would read them ("Mummy", "Granny Jo"). They appear in his stories.') : null,
    store === 'vehicles' ? h('p', { class: 'hint' }, 'His favourite vehicles star in his stories, as photos or drawings.') : null,
    rows.length ? h('div', { class: 'list' }, rows) : h('p', { class: 'hint' }, 'Nothing added yet.'),
    h('button', { class: 'btn big go', onclick: () => editItem(app, store, null) }, `+ Add a ${info.one}`)));
}

function confirmDelete(btn, action) {
  if (btn.dataset.sure) return action();
  btn.dataset.sure = '1';
  btn.textContent = 'Tap again to delete';
  setTimeout(() => { delete btn.dataset.sure; btn.textContent = 'Delete'; }, 3000);
}

function editItem(app, store, rec) {
  const info = COLLECTION_INFO[store];
  const draft = rec ? { ...rec } : { id: newId(), name: '', photo: null, audio: null, colour: 'red' };
  const name = h('input', { class: 'text', value: draft.name, placeholder: info.placeholder, autocomplete: 'off' });
  const colour = store === 'vehicles'
    ? h('div', { class: 'field' }, h('label', {}, 'Colour (for the drawing when there is no photo)'),
      h('select', { class: 'text', onchange: (e) => (draft.colour = e.target.value) },
        Object.keys(COLOURS).map((c) => h('option', { value: c, selected: c === draft.colour }, c))))
    : null;
  show(h('div', { class: 'stage parent-page' },
    h('div', { class: 'parent-top' }, h('h1', {}, rec ? `Edit ${info.one}` : `Add a ${info.one}`), h('button', { class: 'btn soft', onclick: () => collection(app, store) }, '← Back')),
    h('div', { class: 'field' }, h('label', {}, store === 'songs' ? 'Song name' : 'Name or word'), name),
    store === 'songs' ? null : photoPicker(draft.photo, (b) => (draft.photo = b)),
    colour,
    recorder(draft.audio, (b) => (draft.audio = b), info.say),
    h('button', { class: 'btn big go', onclick: async () => {
      draft.name = name.value.trim();
      if (!draft.name) return toast('Add a name first.');
      await put(store, draft);
      const list = app.state[store].filter((x) => x.id !== draft.id);
      app.state[store] = [...list, draft];
      app.refresh();
      toast('Saved');
      collection(app, store);
    } }, 'Save')));
}

// ---------- progress and levels ----------

function progress(app) {
  const st = app.state;
  const queue = stageQueue(st.reading.stage);
  const chips = queue.filter((id) => st.reading.items[id]).map((id) => h('span', { class: `chip box${st.reading.items[id].box}`, title: `${itemKind(id)}, box ${st.reading.items[id].box}` }, id.slice(2)));
  const next = queue.filter((id) => !st.reading.items[id]).slice(0, 4).map((id) => `${id.slice(2)} (${itemKind(id)})`);
  const stageSel = h('select', { class: 'text' }, STAGES.map((s) => h('option', { value: s.id, selected: s.id === st.reading.stage }, s.name)));
  const levelSel = h('select', { class: 'text' }, LEVELS.map((l) => h('option', { value: l.id, selected: l.id === st.maths.level }, `${l.id} · ${l.name}`)));
  const recent = st.sessions.slice(-10).reverse();
  const pct = ([a, b]) => (b ? `${Math.round((100 * a) / b)}%` : '–');

  show(h('div', { class: 'stage parent-page' },
    h('div', { class: 'parent-top' }, h('h1', {}, 'Progress and levels'), back(app)),
    h('h2', {}, 'Reading'),
    h('p', {}, h('strong', {}, STAGES.find((s) => s.id === st.reading.stage).name)),
    chips.length ? h('div', { class: 'chips' }, chips) : h('p', { class: 'hint' }, 'Nothing introduced in this stage yet.'),
    h('p', { class: 'hint' }, 'Darker = more secure. He moves to the next stage when everything here is secure.'),
    next.length ? h('p', {}, 'Coming next: ', next.join(', ')) : null,
    h('h2', {}, 'Maths'),
    h('p', {}, h('strong', {}, `${st.maths.level} · ${LEVELS.find((l) => l.id === st.maths.level).name}`)),
    h('h2', {}, 'Recent sessions'),
    recent.length ? h('table', { class: 'sessions' },
      h('tr', {}, ['Date', 'Cards', 'Story', 'Questions', 'Maths'].map((t) => h('th', {}, t))),
      recent.map((s) => h('tr', {}, h('td', {}, new Date(s.date).toLocaleDateString('en-GB')), h('td', {}, pct(s.cards)), h('td', {}, pct(s.story)), h('td', {}, pct(s.questions)), h('td', {}, pct(s.maths)))))
      : h('p', { class: 'hint' }, 'No sessions yet.'),
    h('h2', {}, 'Change his level'),
    h('div', { class: 'field' }, h('label', {}, 'Reading stage'), stageSel),
    h('div', { class: 'field' }, h('label', {}, 'Maths level'), levelSel),
    h('button', { class: 'btn go', onclick: async () => {
      st.reading.stage = Number(stageSel.value);
      st.maths.level = levelSel.value;
      await Promise.all([kvSet('reading', st.reading), kvSet('maths', st.maths)]);
      toast('Levels saved');
      progress(app);
    } }, 'Save levels')));
}

// ---------- backup ----------

function backup(app) {
  const file = h('input', { type: 'file', accept: 'application/json,.json', class: 'hidden-input', onchange: async () => {
    const f = file.files[0];
    if (!f) return;
    try {
      const snap = readBackup(await f.text());
      restoreBtn.textContent = 'Restoring…';
      await restore(snap);
      toast('Restored');
      setTimeout(() => location.reload(), 600);
    } catch (e) {
      toast(e.message || 'That file could not be read.');
    }
  } });
  const restoreBtn = h('button', { class: 'btn soft', onclick: (e) => confirmRestore(e.currentTarget, () => file.click()) }, 'Restore from a backup file');
  show(h('div', { class: 'stage parent-page' },
    h('div', { class: 'parent-top' }, h('h1', {}, 'Backup'), back(app)),
    h('p', {}, 'Photos, your recordings and his progress live only on this tablet. Save a backup now and then, and copy the file to Google Drive or a computer.'),
    h('button', { class: 'btn big go', onclick: async (e) => {
      e.currentTarget.textContent = 'Saving…';
      const text = await makeBackup(await snapshot());
      const date = new Date().toISOString().slice(0, 10);
      const a = h('a', { href: URL.createObjectURL(new Blob([text], { type: 'application/json' })), download: `little-reader-backup-${date}.json` });
      document.body.append(a);
      a.click();
      a.remove();
      app.state.lastBackup = new Date().toISOString();
      await kvSet('lastBackup', app.state.lastBackup);
      toast('Backup saved to Downloads');
      backup(app);
    } }, 'Save backup'),
    h('h2', {}, 'Restore'),
    h('p', { class: 'hint' }, 'Restoring replaces everything on this tablet with the backup.'),
    restoreBtn, file));
}

function confirmRestore(btn, action) {
  if (btn.dataset.sure) return action();
  btn.dataset.sure = '1';
  btn.textContent = 'Tap again: this replaces everything';
  setTimeout(() => { delete btn.dataset.sure; btn.textContent = 'Restore from a backup file'; }, 4000);
}
