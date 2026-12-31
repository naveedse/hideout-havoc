// Talks to the small server in ../server. The game itself still plays without it once a player has registered.
import type { Profile } from './rules'

/** The edition for game sites (npm run portal): no registration, server, outside links or Google Analytics. */
export const PORTAL = import.meta.env.MODE === 'portal'
export const MIN_AGE = 13 // The same number is in server/server.js.
export type Ranked = { name: string; score: number; stars: number[]; bonus: number[]; you: boolean }

async function call<T>(path: string, p: Profile, body?: unknown): Promise<T> {
  const r = await fetch(`/api/${path}`, {
    method: body ? 'POST' : 'GET',
    body: body ? JSON.stringify(body) : undefined,
    headers: { 'content-type': 'application/json', ...(p.player && { authorization: `Bearer ${p.player.token}` }) },
    signal: AbortSignal.timeout(15000),
  }).catch(() => null)
  const got = await r?.json().catch(() => null)
  if (!r?.ok || !got) throw new Error(got?.error ?? 'No connection. Please try again.')
  return got
}

export const register = (p: Profile, name: string, email: string, age: number) =>
  call<{ name: string; token: string }>('register', p, { name, email, age })
export const feedback = (p: Profile, message: string) => call('feedback', p, { message })
export const ranking = (p: Profile) => call<Ranked[]>('awards', p)

/** Sends the whole record each time, so a result won without a connection arrives with the next one. */
export const sendProgress = (p: Profile) => {
  if (p.player) call('progress', p, { stars: p.stars, best: p.best, bonus: p.bonus }).catch(e => console.warn('Progress not sent', e))
}
