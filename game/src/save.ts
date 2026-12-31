// The local database: IndexedDB, on the player's own device.
// `profile` holds one record. `runs` keeps every finished attempt under a unique id, so an online
// leaderboard can upload them later without counting any twice.
import { newProfile, readProfile, type Profile } from './rules'

export type Run = { id: string; at: number; stage: number; score: number; stars: number }

const request = <T>(r: IDBRequest<T>) =>
  new Promise<T>((ok, fail) => {
    r.onsuccess = () => ok(r.result)
    r.onerror = () => fail(r.error)
  })

let opening: Promise<IDBDatabase> | undefined
function open() {
  return (opening ??= new Promise<IDBDatabase>((ok, fail) => {
    const r = indexedDB.open('hideout-havoc', 3)
    r.onupgradeneeded = e => {
      if (e.oldVersion < 1) {
        r.result.createObjectStore('profile')
        r.result.createObjectStore('runs', { keyPath: 'id' }).createIndex('score', 'score')
        return
      }
      // Version 1 had five stages and version 2 had eight. Enemy HQ is still the last, now the twelfth.
      const hq = e.oldVersion === 1 ? 4 : 7
      const runs = r.transaction!.objectStore('runs').openCursor()
      runs.onsuccess = () => {
        const c = runs.result
        if (!c) return
        if (c.value.stage === hq) c.update({ ...c.value, stage: 11 })
        c.continue()
      }
    }
    r.onsuccess = () => ok(r.result)
    r.onerror = () => fail(r.error)
  }))
}

async function write(store: string, value: unknown, key?: string) {
  const tx = (await open()).transaction(store, 'readwrite')
  tx.objectStore(store).put(value, key)
  await new Promise<void>((ok, fail) => {
    tx.oncomplete = () => ok()
    tx.onabort = tx.onerror = () => fail(tx.error)
  })
}

/** `saved: false` means the browser refuses storage (some private windows): the game still plays. */
export async function loadProfile(): Promise<{ profile: Profile; saved: boolean }> {
  try {
    const raw = await request((await open()).transaction('profile').objectStore('profile').get('me'))
    return { profile: readProfile(raw), saved: true }
  } catch (e) {
    console.error('Local database unavailable', e)
    return { profile: newProfile(), saved: false }
  }
}

export const saveProfile = (p: Profile) => write('profile', structuredClone(p), 'me')

export async function addRun(stage: number, score: number, stars: number) {
  // Not randomUUID: browsers hide it on plain http, which is how a phone opens the game from your Mac.
  const id = Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(16).padStart(8, '0')).join('')
  await write('runs', { id, at: Date.now(), stage, score, stars } satisfies Run)
}

export async function topRuns(n: number): Promise<Run[]> {
  const cursor = (await open()).transaction('runs').objectStore('runs').index('score').openCursor(null, 'prev')
  const out: Run[] = []
  return new Promise((ok, fail) => {
    cursor.onerror = () => fail(cursor.error)
    cursor.onsuccess = () => {
      const c = cursor.result
      if (!c || out.length === n) return ok(out)
      out.push(c.value)
      c.continue()
    }
  })
}
