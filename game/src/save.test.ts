import 'fake-indexeddb/auto'
import { IDBFactory } from 'fake-indexeddb'
import { expect, test, vi } from 'vitest'

for (const [version, stars, moved] of [
  [1, [3, 3, 2, 1, 2], [3, 3, 2, 1, 0, 0, 0, 0, 0, 0, 0, 2]],
  [2, [3, 3, 2, 1, 1, 1, 1, 2], [3, 3, 2, 1, 1, 1, 1, 0, 0, 0, 0, 2]],
] as const)
  test(`a database from version ${version} opens with its progress in the right stages`, async () => {
    globalThis.indexedDB = new IDBFactory()
    vi.resetModules()
    const { loadProfile, topRuns } = await import('./save')
    await new Promise<void>((ok, fail) => {
      const r = indexedDB.open('hideout-havoc', version)
      r.onerror = () => fail(r.error)
      r.onupgradeneeded = () => {
        r.result.createObjectStore('profile').put({ coins: 90, stars, best: stars }, 'me')
        const runs = r.result.createObjectStore('runs', { keyPath: 'id' })
        runs.createIndex('score', 'score')
        runs.put({ id: 'a', at: 1, stage: stars.length - 1, score: 9, stars: 2 })
        runs.put({ id: 'b', at: 2, stage: 1, score: 5, stars: 3 })
      }
      r.onsuccess = () => { r.result.close(); ok() }
    })
    expect((await loadProfile()).profile).toMatchObject({ coins: 90, stars: moved, guns: ['blaster'], chances: 3 })
    expect((await topRuns(5)).map(r => r.stage)).toEqual([11, 1])
  })
