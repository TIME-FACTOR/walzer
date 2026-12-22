// The artist's own sounds: files dropped into Sounds, kept on this computer (IndexedDB)
// and playable in any song by the name they were given.

const HOST = "https://my-sounds.invalid/";
const MAX_SECONDS = 30;
const MAX_BYTES = 64 * 1024 * 1024;

export interface MySound {
  name: string;
  file: Blob;
  seconds: number;
  added: number;
}

const sounds = new Map<string, MySound>();

const open = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("soundscrypt", 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore("sounds", { keyPath: "name" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
async function store<T>(
  mode: IDBTransactionMode,
  act: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction("sounds", mode);
      const request = act(tx.objectStore("sounds"));
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = tx.onabort = () => reject(tx.error ?? request.error);
    });
  } finally {
    db.close();
  }
}

/** Reads the kept sounds; without storage (a private window) the list starts empty. */
export async function loadMine() {
  try {
    for (const sound of await store<MySound[]>("readonly", (s) => s.getAll()))
      sounds.set(sound.name, sound);
  } catch {}
}

export const mine = () =>
  [...sounds.values()].sort((a, b) => b.added - a.added);

/** The name a file gets in code: "Kick 01 (dry).wav" → kick_01_dry. */
export function soundName(file: string, taken: (name: string) => boolean) {
  const base =
    file
      .replace(/\.[^.]+$/, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 32) || "sound";
  const start = /^\d/.test(base) ? `s${base}` : base;
  let name = start;
  for (let n = 2; taken(name); n++) name = `${start}_${n}`;
  return name;
}

export async function addMine(
  file: File,
  taken: (name: string) => boolean,
): Promise<MySound> {
  if (file.size > MAX_BYTES) throw new Error(`${file.name} is over 64 MB.`);
  let seconds: number;
  try {
    const context = new OfflineAudioContext(1, 1, 48000);
    seconds = (await context.decodeAudioData(await file.arrayBuffer()))
      .duration;
  } catch {
    throw new Error(
      `${file.name} could not be read. WAV, AIFF, FLAC, MP3 and M4A files work.`,
    );
  }
  if (seconds > MAX_SECONDS)
    throw new Error(
      `${file.name} is ${Math.round(seconds)} seconds long. Sounds can be up to ${MAX_SECONDS} seconds; trim it first.`,
    );
  const sound: MySound = {
    name: soundName(file.name, (n) => sounds.has(n) || taken(n)),
    // A plain Blob: WebKit cannot always store a File from the disk.
    file: new Blob([await file.arrayBuffer()], { type: file.type }),
    seconds,
    added: Date.now(),
  };
  sounds.set(sound.name, sound);
  await store("readwrite", (s) => s.put(sound));
  return sound;
}

export async function removeMine(name: string) {
  sounds.delete(name);
  await store("readwrite", (s) => s.delete(name));
}

/** Sounds the host brings, such as Chip Vault's chips: a name with one file per variant. */
export interface HostSound {
  name: string;
  label: string;
  files: Blob[];
}
const hosted = new Map<string, HostSound>();
export const hostSounds = () => [...hosted.values()];
export function addHostSound(sound: HostSound) {
  if (/^[a-z][a-z0-9_]*$/.test(sound.name) && sound.files.length)
    hosted.set(sound.name, sound);
}

/** What the compiler needs: each name and the address the loader asks for. */
export const mineForCompiler = () =>
  Object.fromEntries([
    ...hostSounds().map((s) => [
      s.name,
      s.files.map((_, i) => ({ url: `${HOST}host/${s.name}/${i}` })),
    ]),
    ...mine().map((s) => [
      s.name,
      [{ url: `${HOST}${encodeURIComponent(s.name)}?v=${s.added}` }],
    ]),
  ]);

export const isMine = (url: string | undefined) => !!url?.startsWith(HOST);

/** Answers the loader's requests for own sounds from the kept files. */
export async function fetchWithMine(url: string, init?: RequestInit) {
  if (!isMine(url)) return fetch(url, init);
  const path = decodeURIComponent(new URL(url).pathname.slice(1));
  const [, host, variant] = /^host\/(\w+)\/(\d+)$/.exec(path) ?? [];
  const file = host
    ? hosted.get(host)?.files[Number(variant)]
    : sounds.get(path)?.file;
  return file ? new Response(file) : new Response(null, { status: 404 });
}
