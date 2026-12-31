// Every rule of the game that is plain arithmetic. No Phaser and no DOM, so tests can run it.
import dialogue from '../../design/walkthrough/dialogue.json'
import balance from '../../design/walkthrough/game-balance.json'

export { balance }
export type EnemyId = 'scout' | 'gunner' | 'sniper' | 'shield_trooper' | 'heavy'
export type UpgradeId = 'max_health' | 'reload' | 'magazine'
export type GunId = 'blaster' | 'scatter' | 'rapid' | 'longshot' | 'boomer'
export type Loot = 'health' | 'power' | 'gun' | 'bomb'
export type HelperStyle = keyof typeof balance.companion.styles
export type ShotStyle = 'ice' | 'fire' | 'electric' | 'ink'
/** Some enemies fly, and some vanish and come back in another hideout. */
export type Power = 'fly' | 'vanish'
/** Anyone who can be shot at. */
export type FoeId = EnemyId | 'boss' | 'parrot'
export type EnemyRules = (typeof balance.enemies)[number]
export type Attack = 'roll' | 'lob' | 'fall' | 'charge' | 'fan' | 'parrot'
export type BossRules = EnemyRules & { attack: Attack; special_damage: number }
export type Line = { who: 'hero' | 'boss'; text: string; voice: string | null }

export const STAGES = balance.stages
export const BONUSES = balance.bonus.stages
export const GUNS = balance.guns
export const MAX_LEVEL = 3
/** What the hero and each stage's boss say to each other. */
export const TALK = dialogue as Record<string, { boss: string; before: Line[]; after: Line[] }>
export const CHANCES = balance.continue.chances_per_run

export type Profile = {
  coins: number
  stars: number[]
  best: number[]
  upgrades: Record<UpgradeId, number>
  guns: GunId[]
  gun: GunId
  /** Continues left in this run. A run lasts from stage to stage until a stage is given up or Enemy HQ falls. */
  chances: number
  sound: boolean
  music: boolean
  lights: boolean
  /** The most coins won in each bonus stage, and 0 until it has been finished once. */
  bonus: number[]
  /** Silences everything at once. Sound and music keep their own settings underneath. */
  muted: boolean
  /** Who registered on this device. The token proves it to the server. */
  player: { name: string; token: string } | null
  /** Has seen how to play. */
  taught: boolean
}

export type RunResult = { score: number; health: number; shots: number; hits: number; continues: number; bestCombo: number }

export const newProfile = (): Profile => ({
  coins: 0,
  stars: STAGES.map(() => 0),
  best: STAGES.map(() => 0),
  upgrades: { max_health: 0, reload: 0, magazine: 0 },
  guns: ['blaster'],
  gun: 'blaster',
  chances: CHANCES,
  sound: true,
  music: true,
  lights: true,
  bonus: BONUSES.map(() => 0),
  muted: false,
  player: null,
  taught: false,
})

const count = (v: unknown, max = Number.MAX_SAFE_INTEGER) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(0, Math.floor(v))) : 0

/** Turns whatever is in the database into a usable profile, so an old or damaged save never crashes the game. */
export function readProfile(raw: unknown): Profile {
  const r = { ...(raw as Partial<Profile>) }
  // Older versions had five stages, then eight. Enemy HQ was always the last, and new stages go in before it.
  const spread = (v: unknown) => {
    if (!Array.isArray(v) || (v.length !== 5 && v.length !== 8)) return v as number[] | undefined
    return [...v.slice(0, -1), ...Array(STAGES.length - v.length).fill(0), v.at(-1)] as number[]
  }
  r.stars = spread(r.stars)
  r.best = spread(r.best)
  const guns = GUNS.map(g => g.id as GunId).filter(id => id === 'blaster' || (Array.isArray(r.guns) && r.guns.includes(id)))
  return {
    coins: count(r.coins),
    stars: STAGES.map((_, i) => count(r.stars?.[i], 3)),
    best: STAGES.map((_, i) => count(r.best?.[i])),
    upgrades: {
      max_health: count(r.upgrades?.max_health, MAX_LEVEL),
      reload: count(r.upgrades?.reload, MAX_LEVEL),
      magazine: count(r.upgrades?.magazine, MAX_LEVEL),
    },
    guns,
    gun: guns.includes(r.gun!) ? r.gun! : 'blaster',
    chances: r.chances === undefined ? CHANCES : count(r.chances, CHANCES),
    sound: r.sound !== false,
    music: r.music !== false,
    lights: r.lights !== false,
    bonus: BONUSES.map((_, i) => count(r.bonus?.[i])),
    muted: r.muted === true,
    player: typeof r.player?.name === 'string' && typeof r.player.token === 'string' ? { name: r.player.name, token: r.player.token } : null,
    taught: r.taught === true,
  }
}

export const enemyRules = (id: EnemyId): EnemyRules => balance.enemies.find(e => e.id === id)!

/** A boss in the shape of an enemy, so shots, points and the Companion treat both alike. */
export const bossRules = (stageId: string) =>
  ({ ...balance.boss, ...balance.bosses[stageId as keyof typeof balance.bosses] }) as unknown as BossRules

export const isOpen = (p: Profile, stage: number) => stage === 0 || p.stars[stage - 1] > 0 || p.stars[stage] > 0

/** The enemy a stage introduces, if it brings a new one. */
export const introducedIn = (stage: number) => balance.enemies.find(e => e.unlock_stage === stage + 1)

export const maxHealth = (p: Profile) => balance.hero.health + 10 * p.upgrades.max_health

/** A gun with the player's upgrades. The magazine upgrade adds a sixth per level: 2 rounds on the Blaster. */
export function gunStats(p: Profile, id: GunId) {
  const g = GUNS.find(g => g.id === id)!
  return {
    ...g,
    reload: g.reload_s - 0.2 * p.upgrades.reload,
    magazine: Math.round(g.magazine * (1 + p.upgrades.magazine / 6)),
  }
}

/** Buys a gun, or just picks it up when it is already owned. */
export function takeGun(p: Profile, id: GunId): boolean {
  if (!p.guns.includes(id)) {
    const { price } = GUNS.find(g => g.id === id)!
    if (p.coins < price) return false
    p.coins -= price
    p.guns.push(id)
  }
  p.gun = id
  return true
}

/** The Companion power opens for good once its stage has been cleared. */
export const hasCompanion = (p: Profile) => p.stars[balance.companion.unlock_after_stage - 1] > 0

/** Who comes when the hero calls for help in a stage. */
export const helpersIn = (stage: number) => balance.companion.by_stage[STAGES[stage].id as keyof typeof balance.companion.by_stage] as HelperStyle[]

/** How an enemy's shots look, or undefined for plain ones. */
export const shotStyle = (stageId: string, id: FoeId) =>
  (balance.shots.by_stage as Record<string, Partial<Record<FoeId, ShotStyle>>>)[stageId][id]

/** What each drum of a zone holds. `roll` is 0 to 1. */
export const drumContents = (zone: number, roll: number) =>
  [balance.drums.first_drum_by_zone[zone], balance.drums.second_drum[Math.floor(roll * balance.drums.second_drum.length)]] as Loot[]

/** Points multiplier for the nth defeat in a row, counting from 1. */
export const multiplier = (defeats: number) =>
  balance.combo.steps.reduce((m, [from, times]) => (defeats >= from ? times : m), 1)

export const accuracy = (r: Pick<RunResult, 'shots' | 'hits'>) => (r.shots ? Math.round((100 * r.hits) / r.shots) : 0)

export const clearBonus = (r: RunResult) =>
  balance.clear_bonus.per_health_point * r.health + balance.clear_bonus.per_accuracy_percent * accuracy(r)

const STAR_HEALTH = 50
const STAR_ACCURACY = 70

export const starsFor = (r: RunResult) =>
  r.health < STAR_HEALTH ? 1 : accuracy(r) >= STAR_ACCURACY && !r.continues ? 3 : 2

/** What this run missed for its next star, or nothing when it won all three. */
export function starHint(r: RunResult) {
  const stars = starsFor(r)
  if (stars === 1) return `Finish with ${STAR_HEALTH} health or more for 2 stars`
  if (stars === 3) return ''
  if (accuracy(r) >= STAR_ACCURACY) return 'Finish without a continue for 3 stars'
  return `Finish with ${STAR_ACCURACY}% accuracy${r.continues ? ' and no continue' : ''} for 3 stars`
}

export const chestCoins = (p: Profile, stage: number) =>
  Math.floor(STAGES[stage].chest_coins * (p.stars[stage] ? balance.replay_chest_share : 1))

/** Records a cleared stage. Enemy coins were already added while playing; this adds the chest. */
export function applyClear(p: Profile, stage: number, r: RunResult) {
  const chest = chestCoins(p, stage)
  const stars = starsFor(r)
  const total = r.score + clearBonus(r)
  p.coins += chest
  p.stars[stage] = Math.max(p.stars[stage], stars)
  p.best[stage] = Math.max(p.best[stage], total)
  return { chest, stars, total }
}

/** The bonus stage that opens when a stage is cleared, or -1. */
export const bonusAfter = (stage: number) => BONUSES.findIndex(b => b.after_stage === stage + 1)
export const bonusOpen = (p: Profile, i: number) => p.stars[BONUSES[i].after_stage - 1] > 0

export const AWARDS = [
  { name: 'First Raid', how: 'Clear stage 1', icon: 'knife', won: (p: Won) => p.stars[0] > 0 },
  { name: 'Hideout Hunter', how: 'Clear 6 stages', icon: 'gun-blaster', won: (p: Won) => p.stars.filter(Boolean).length >= 6 },
  { name: 'Coin Catcher', how: 'Finish every bonus stage', icon: 'coin', won: (p: Won) => p.bonus.every(Boolean) },
  { name: 'HQ Captured', how: 'Clear Enemy HQ', icon: 'chest_open', won: (p: Won) => p.stars.at(-1)! > 0 },
  { name: 'Master of Havoc', how: 'Earn all 36 stars', icon: 'star', won: (p: Won) => p.stars.every(n => n === 3) },
]
type Won = Pick<Profile, 'stars' | 'bonus'>

/** Pays for a finished bonus stage: everything the first time, a share after that. */
export function applyBonus(p: Profile, i: number, won: number) {
  const paid = Math.floor(won * (p.bonus[i] ? balance.bonus.replay_share : 1))
  p.coins += paid
  p.bonus[i] = Math.max(p.bonus[i], won, 1)
  return paid
}

/** Price of the next level, or null at the top level. */
export const upgradePrice = (p: Profile, id: UpgradeId): number | null =>
  balance.shop.find(s => s.id === id)!.prices[p.upgrades[id]] ?? null

export function buyUpgrade(p: Profile, id: UpgradeId): boolean {
  const price = upgradePrice(p, id)
  if (price === null || p.coins < price) return false
  p.coins -= price
  p.upgrades[id]++
  return true
}

/** Who appears in a zone, in order. The zone where a type is first met opens with one of them alone. */
export function zoneRoster(stage: number, zone: number): { id: EnemyId; alone: boolean; power?: Power }[] {
  const counts = STAGES[stage].zones[zone] as Partial<Record<EnemyId, number>>
  const left = Object.entries(counts).map(([id, n]) => ({ id: id as EnemyId, n: n! }))
  const list: EnemyId[] = []
  while (left.some(e => e.n > 0)) for (const e of left) if (e.n-- > 0) list.push(e.id)

  const fresh = introducedIn(stage)?.id as EnemyId | undefined
  const seen = STAGES[stage].zones.slice(0, zone).some(z => fresh! in z)
  if (!stage || !fresh || seen || !(fresh in counts)) return empower(stage, zone, list)
  list.splice(list.indexOf(fresh), 1)
  return [{ id: fresh, alone: true }, ...empower(stage, zone, list)]
}

/** Gives the stage's flying and vanishing powers to enemies that can use them. Snipers and Heavies can't. */
function empower(stage: number, zone: number, list: EnemyId[]) {
  const all = list.map(id => ({ id, alone: false, power: undefined as Power | undefined }))
  const n = (balance.enemy_powers.by_stage as Record<string, Record<Power, number[]>>)[STAGES[stage].id]
  const give = (power: Power, ids: EnemyId[]) => ids.flatMap(id => all.filter(e => e.id === id && !e.power)).slice(0, n[power][zone]).forEach(e => (e.power = power))
  if (n) {
    give('fly', ['gunner', 'scout'])
    give('vanish', ['scout', 'shield_trooper', 'gunner'])
  }
  return all
}
