// Backup file encoding: Blobs (photos, recordings) become base64 so everything fits in one JSON file.
// Pure module: works in the browser and in Node 18+.

export const BACKUP_APP = 'little-reader';
export const BACKUP_VERSION = 1;

function bytesToBase64(bytes) {
  let bin = '';
  const CH = 0x8000;
  for (let i = 0; i < bytes.length; i += CH) bin += String.fromCharCode(...bytes.subarray(i, i + CH));
  return btoa(bin);
}

function base64ToBytes(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export async function encodeValue(v) {
  if (v instanceof Blob) return { __blob: bytesToBase64(new Uint8Array(await v.arrayBuffer())), type: v.type };
  if (Array.isArray(v)) return Promise.all(v.map(encodeValue));
  if (v && typeof v === 'object') {
    const out = {};
    for (const [k, x] of Object.entries(v)) out[k] = await encodeValue(x);
    return out;
  }
  return v;
}

export function decodeValue(v) {
  if (v && typeof v === 'object' && typeof v.__blob === 'string') return new Blob([base64ToBytes(v.__blob)], { type: v.type || '' });
  if (Array.isArray(v)) return v.map(decodeValue);
  if (v && typeof v === 'object') {
    const out = {};
    for (const [k, x] of Object.entries(v)) out[k] = decodeValue(x);
    return out;
  }
  return v;
}

// snapshot: { kv: {key: value}, stores: {name: [records]} }
export async function makeBackup(snapshot) {
  return JSON.stringify({ app: BACKUP_APP, version: BACKUP_VERSION, exportedAt: new Date().toISOString(), data: await encodeValue(snapshot) });
}

export function readBackup(text) {
  const parsed = JSON.parse(text);
  if (parsed.app !== BACKUP_APP) throw new Error('This file is not a Little Reader backup.');
  if (parsed.version > BACKUP_VERSION) throw new Error('This backup is from a newer version of the app.');
  return decodeValue(parsed.data);
}
