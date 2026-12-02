"""Make missing story-book pictures with free FLUX image services (no account needed).

Backends (all FLUX.1-schnell, all free):
  --cloudflare  Cloudflare Workers AI. Set CF_ACCOUNT_ID and CF_API_TOKEN (free account, about 57-170 pictures a day).
  --hf          Hugging Face demo. Set HF_TOKEN from a free account for a bigger daily quota (3 a day without one).
  (default)     Pollinations. No key, but it rate-limits hard and then sends a stamped placeholder picture;
                repeats are detected and rejected.

Usage:
  node -e "import('./src/books.js').then(m => console.log(JSON.stringify({books: m.BOOKS, style: m.ART_STYLE})))" > books.json
  python tools/book-art.py books.json [--hf]

Skips pictures that already exist, so it can be re-run when the free GPU quota resets.
Each book uses one fixed seed and the full character description on every page, to keep the character alike.
Writes assets/books/<id>/<n>.webp (and cover.webp when missing). Run `node tools/precache.mjs` afterwards.
"""
import base64, hashlib, json, os, subprocess, sys, tempfile, time, urllib.parse, urllib.request, zlib

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'books')


def main(src):
    data = json.load(open(src, encoding='utf-8'))
    use_hf = '--hf' in sys.argv
    if use_hf:
        from gradio_client import Client
        client = Client('black-forest-labs/FLUX.1-schnell', token=os.environ.get('HF_TOKEN'), verbose=False)
    seen = set()
    made = 0
    for book in data['books']:
        # --seed-offset N gives a fresh try for pages deleted after review (text in the picture, drift).
        offset = int(sys.argv[sys.argv.index('--seed-offset') + 1]) if '--seed-offset' in sys.argv else 0
        seed = zlib.crc32(book['id'].encode()) % 100000 + offset
        folder = os.path.join(ROOT, book['id'])
        os.makedirs(folder, exist_ok=True)
        jobs = [('cover', f"Book cover portrait of {book['hero']}, three-quarter view, plain soft cream background.")]
        jobs += [(str(i + 1), f"{book['hero']}. Scene: {p['art']}.") for i, p in enumerate(book['pages'])]
        for name, scene in jobs:
            out = os.path.join(folder, f'{name}.webp')
            if os.path.exists(out):
                continue
            prompt = f"{data['style']} {scene}"
            try:
                if '--cloudflare' in sys.argv:
                    src_img = cloudflare(prompt, seed)
                elif use_hf:
                    src_img = client.predict(prompt=prompt, seed=seed, randomize_seed=False, width=1024, height=768,
                                             num_inference_steps=4, api_name='/infer')[0]
                else:
                    src_img = pollinations(prompt, seed)
            except Exception as e:  # usually a free quota; stop and try again later
                print(f'stopped at {book["id"]}/{name}: {e}')
                print(f'made {made}')
                return
            digest = hashlib.sha1(open(src_img, 'rb').read()).hexdigest()
            if digest in seen:  # a repeated picture is a rate-limit placeholder, not a page
                print(f'stopped at {book["id"]}/{name}: the service sent a repeated (placeholder) picture')
                print(f'made {made}')
                return
            seen.add(digest)
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src_img, '-vf', 'scale=1024:-1', '-c:v', 'libwebp',
                            '-quality', '78', out], check=True)
            made += 1
            print(f'{book["id"]}/{name}', flush=True)
    print(f'made {made}, all done')


def cloudflare(prompt, seed):
    acct, token = os.environ['CF_ACCOUNT_ID'], os.environ['CF_API_TOKEN']
    req = urllib.request.Request(
        f'https://api.cloudflare.com/client/v4/accounts/{acct}/ai/run/@cf/black-forest-labs/flux-1-schnell',
        # This endpoint rejects a 'seed' field, so the pictures differ run to run; the full character text keeps them alike.
        data=json.dumps({'prompt': prompt[:2048], 'steps': 4}).encode(),
        headers={'Authorization': f'Bearer {token}', 'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            img = base64.b64decode(json.load(r)['result']['image'])
    except urllib.error.HTTPError as e:
        raise RuntimeError(f'HTTP {e.code}: {e.read().decode()[:300]}')
    path = os.path.join(tempfile.gettempdir(), f'book-art-{seed}.jpg')
    open(path, 'wb').write(img)
    return path


def pollinations(prompt, seed, tries=8):
    url = ('https://image.pollinations.ai/prompt/' + urllib.parse.quote(prompt) +
           f'?width=1024&height=768&model=flux&seed={seed}&nologo=true')
    for attempt in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'book-art/1.0'}), timeout=180) as r:
                data = r.read()
            if not (data[:2] == bytes([0xFF, 0xD8]) or b'WEBP' in data[:16] or data[1:4] == b'PNG'):
                raise RuntimeError('not an image')
            path = os.path.join(tempfile.gettempdir(), f'book-art-{seed}.img')
            open(path, 'wb').write(data)
            time.sleep(16)  # the free tier allows about one picture at a time
            return path
        except Exception as e:  # busy (503/429/402): wait and retry
            if attempt == tries - 1:
                raise
            time.sleep(20 + 10 * attempt)


if __name__ == '__main__':
    main(sys.argv[1])
