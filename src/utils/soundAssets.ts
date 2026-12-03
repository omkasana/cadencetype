export interface SoundPackConfig {
  id?: string;
  name?: string;
  defines?: Record<string, [number, number]>;
}

let cachedConfigPromise: Promise<SoundPackConfig | null> | null = null;
let cachedAudioBytesPromise: Promise<ArrayBuffer | null> | null = null;

export function loadSoundPackConfig(): Promise<SoundPackConfig | null> {
  if (!cachedConfigPromise) {
    cachedConfigPromise = fetch('/sounds/config.json')
      .then((res) => (res.ok ? (res.json() as Promise<SoundPackConfig>) : null))
      .catch(() => null);
  }
  return cachedConfigPromise;
}

export function loadSoundPackBytes(): Promise<ArrayBuffer | null> {
  if (!cachedAudioBytesPromise) {
    cachedAudioBytesPromise = fetch('/sounds/sound.ogg')
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .catch(() => null);
  }
  return cachedAudioBytesPromise;
}

export async function preloadSoundLibrary(): Promise<boolean> {
  try {
    const [cfg, bytes] = await Promise.all([
      loadSoundPackConfig(),
      loadSoundPackBytes(),
    ]);
    return Boolean(cfg && bytes);
  } catch {
    return false;
  }
}
