"""Voice every line and word in texts.json with a free Microsoft neural voice (edge-tts).

Usage:
  node tools/voice-texts.mjs > texts.json
  python tools/voice.py texts.json

Writes assets/voice/l/*.mp3 (lines, with word timings for highlighting), assets/voice/w/*.mp3 (single words)
and assets/voice/index.json. Clips that already exist are kept, so re-running only voices what's new.
Needs `pip install -U edge-tts` (an old version gets a 403 from the service).
"""
import asyncio, hashlib, json, os, re, subprocess, sys
import edge_tts

VOICE = 'en-GB-LibbyNeural'
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'voice')


def key(text):  # must match voiceKey() in src/voicekeys.js
    t = text.lower().replace('’', "'").replace('‘', "'").replace('-', ' ')
    t = re.sub(r"[^a-z0-9' ]+", ' ', t)
    t = re.sub(r"'(?![a-z])|(?<![a-z])'", ' ', t)
    return re.sub(r'\s+', ' ', t).strip()


def spoken(text):
    # Fragments split at a name can start with punctuation ('! It is sad.'); drop it so it isn't read out.
    return re.sub(r'^[\s!?.,;:"\']+', '', text).strip()


def squeeze(path, lead):
    # Trim the silence the service pads clips with (trailing always, leading only for single words, so line
    # timings stay true), and re-encode as 32 kbps mono MP3. Halves the size and tightens spliced names.
    trim = 'silenceremove=start_periods=1:start_threshold=-45dB,' if lead else ''
    af = f'{trim}areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,apad=pad_dur=0.08'
    tmp = path + '.tmp.mp3'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', path, '-af', af, '-ac', '1', '-b:a', '32k', tmp], check=True)
    os.replace(tmp, path)


async def synth(text, path, rate, marks=None, tries=4):
    for attempt in range(tries):
        try:
            c = edge_tts.Communicate(text, VOICE, rate=rate, boundary='WordBoundary')
            out, got = bytearray(), []
            async for ch in c.stream():
                if ch['type'] == 'audio':
                    out += ch['data']
                elif ch['type'] == 'WordBoundary':
                    got.append([round(ch['offset'] / 1e4), key(ch['text'])])
            if not out:
                raise RuntimeError('no audio')
            with open(path, 'wb') as f:
                f.write(out)
            await asyncio.to_thread(squeeze, path, marks is None)
            if marks is not None:
                marks.extend(got)
            return True
        except Exception as e:  # the service sometimes drops a connection; back off and retry
            if attempt == tries - 1:
                print('FAILED', repr(text), e, file=sys.stderr)
                return False
            await asyncio.sleep(2 * (attempt + 1))


async def main(src):
    data = json.load(open(src, encoding='utf-8'))
    os.makedirs(os.path.join(ROOT, 'l'), exist_ok=True)
    os.makedirs(os.path.join(ROOT, 'w'), exist_ok=True)
    idx_path = os.path.join(ROOT, 'index.json')
    old = json.load(open(idx_path, encoding='utf-8')) if os.path.exists(idx_path) else {'lines': {}, 'words': {}}
    index = {'voice': VOICE, 'lines': {}, 'words': {}}
    sem = asyncio.Semaphore(4)
    jobs = []

    async def do_line(k, text):
        name = hashlib.sha1(k.encode()).hexdigest()[:12] + '.mp3'
        path = os.path.join(ROOT, 'l', name)
        prev = old['lines'].get(k)
        if prev and os.path.exists(path):
            index['lines'][k] = prev
            return
        async with sem:
            marks = []
            if await synth(text, path, '-10%', marks):
                index['lines'][k] = [name, marks]

    async def do_word(k):
        name = re.sub(r"[^a-z0-9]+", '_', k) + '.mp3'
        path = os.path.join(ROOT, 'w', name)
        if k in old['words'] and os.path.exists(path):
            index['words'][k] = name
            return
        async with sem:
            # A full stop gives the word a finished, falling tone instead of sounding cut off.
            if await synth(k + '.', path, '-5%'):
                index['words'][k] = name

    seen = set()
    for text in data['lines']:
        k = key(text)
        if k and k not in seen:
            seen.add(k)
            jobs.append(do_line(k, spoken(text)))
    for w in data['words']:
        k = key(w)
        if k and k not in index['words']:
            jobs.append(do_word(k))
    total = len(jobs)
    done = 0
    for coro in asyncio.as_completed(jobs):
        await coro
        done += 1
        if done % 100 == 0:
            print(f'{done}/{total}', flush=True)

    # Drop clips no longer used.
    keep_l = {v[0] for v in index['lines'].values()}
    keep_w = set(index['words'].values())
    for sub, keep in (('l', keep_l), ('w', keep_w)):
        for f in os.listdir(os.path.join(ROOT, sub)):
            if f not in keep:
                os.remove(os.path.join(ROOT, sub, f))
    index['lines'] = dict(sorted(index['lines'].items()))
    index['words'] = dict(sorted(index['words'].items()))
    with open(idx_path, 'w', encoding='utf-8') as f:
        json.dump(index, f, separators=(',', ':'))
    print(f"lines {len(index['lines'])}, words {len(index['words'])}")


if __name__ == '__main__':
    if sys.argv[1] == '--squeeze-existing':  # one-off for clips made before squeeze() existed
        from concurrent.futures import ThreadPoolExecutor
        jobs = [(os.path.join(ROOT, d, f), d == 'w') for d in ('l', 'w') for f in os.listdir(os.path.join(ROOT, d))]
        with ThreadPoolExecutor(8) as ex:
            list(ex.map(lambda j: squeeze(*j), jobs))
        print('squeezed', len(jobs))
    else:
        asyncio.run(main(sys.argv[1]))
