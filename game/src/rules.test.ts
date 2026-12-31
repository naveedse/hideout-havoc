import 'fake-indexeddb/auto'
import { expect, test } from 'vitest'
import * as R from './rules'
import { STAGES } from './rules'
import { drumSpots, KINDS, LAYOUT } from './stages'
import { addRun, loadProfile, saveProfile, topRuns } from './save'

const run = (o: Partial<R.RunResult> = {}): R.RunResult => ({ score: 1000, health: 100, shots: 10, hits: 10, continues: 0, bestCombo: 1, ...o })

test('combo steps at the 5th and 10th defeat', () => {
  expect([1, 4, 5, 9, 10, 30].map(R.multiplier)).toEqual([1, 1, 2, 2, 3, 3])
})

test('stars and clear bonus', () => {
  expect(R.clearBonus(run())).toBe(2000)
  expect(R.starsFor(run())).toBe(3)
  expect(R.starsFor(run({ hits: 6 }))).toBe(2)
  expect(R.starsFor(run({ continues: 1 }))).toBe(2)
  expect(R.starsFor(run({ health: 49 }))).toBe(1)
  expect(R.accuracy({ shots: 0, hits: 0 })).toBe(0)
})

test('the hint names what this run missed for its next star', () => {
  expect(R.starHint(run())).toBe('')
  expect(R.starHint(run({ hits: 7, health: 50 }))).toBe('')
  expect(R.starHint(run({ hits: 6 }))).toBe('Finish with 70% accuracy for 3 stars')
  expect(R.starHint(run({ continues: 1 }))).toBe('Finish without a continue for 3 stars')
  expect(R.starHint(run({ hits: 6, continues: 2 }))).toBe('Finish with 70% accuracy and no continue for 3 stars')
  // Health comes first: without it, nothing else counts.
  expect(R.starHint(run({ health: 49 }))).toBe('Finish with 50 health or more for 2 stars')
  expect(R.starHint(run({ health: 49, hits: 6, continues: 1 }))).toBe('Finish with 50 health or more for 2 stars')
})

test('first clear pays the full chest and opens the next stage, a replay pays a quarter and never lowers a record', () => {
  const p = R.newProfile()
  expect(R.isOpen(p, 1)).toBe(false)
  expect(R.applyClear(p, 0, run()).chest).toBe(100)
  expect(R.isOpen(p, 1)).toBe(true)
  expect(R.applyClear(p, 0, run({ score: 1, health: 10 })).chest).toBe(25)
  expect(p).toMatchObject({ coins: 125, stars: [3, ...Array(11).fill(0)], best: [3000, ...Array(11).fill(0)] })
})

test('shop charges, refuses and stops at the top level', () => {
  const p = { ...R.newProfile(), coins: 1649 }
  expect([1, 2, 3].map(() => R.buyUpgrade(p, 'reload'))).toEqual([true, true, false])
  p.coins = 1050
  expect(R.buyUpgrade(p, 'reload')).toBe(true)
  expect(R.upgradePrice(p, 'reload')).toBe(null)
  expect(R.buyUpgrade({ ...p, coins: 9999 }, 'reload')).toBe(false)
  expect(p.coins).toBe(0)
  expect(R.gunStats(p, 'blaster').reload).toBeCloseTo(0.6)
})

test('the whole shop costs about what one full run earns', () => {
  const earned = STAGES.reduce((n, s, i) => n + s.chest_coins + R.bossRules(s.id).coins + s.zones.flatMap((_, z) => R.zoneRoster(i, z)).reduce((m, e) => m + R.enemyRules(e.id).coins, 0), 0)
    + R.BONUSES.reduce((n, b) => n + b.typical_coins, 0)
  const cost = [...R.GUNS.map(g => g.price), ...R.balance.shop.flatMap(s => s.prices)].reduce((a, b) => a + b, 0)
  expect(cost / earned).toBeGreaterThan(0.9)
  expect(cost / earned).toBeLessThan(1.1)
})

test('guns are bought once, kept, and switched for free', () => {
  const p = { ...R.newProfile(), coins: 610 }
  expect(R.takeGun(p, 'boomer')).toBe(false)
  expect(R.takeGun(p, 'rapid')).toBe(true)
  expect(R.takeGun(p, 'blaster')).toBe(true)
  expect(R.takeGun(p, 'rapid')).toBe(true)
  expect(p).toMatchObject({ coins: 10, guns: ['blaster', 'rapid'], gun: 'rapid' })
  p.upgrades.magazine = 3
  expect(R.GUNS.map(g => R.gunStats(p, g.id as R.GunId).magazine)).toEqual([18, 9, 30, 8, 5])
  for (const g of R.GUNS) expect(R.gunStats({ ...p, upgrades: { max_health: 0, reload: 3, magazine: 0 } }, g.id as R.GunId).reload).toBeGreaterThan(0)
})

test('every zone has a drum with something fixed and one with a surprise', () => {
  expect([0, 1, 2].map(z => R.drumContents(z, 0))).toEqual([['power', 'gun'], ['health', 'gun'], ['health', 'gun']])
  expect(R.drumContents(0, 0.999)[1]).toBe('health')
})

test('a bonus stage opens after every fourth stage and pays in full once', () => {
  expect([2, 3, 7, 11].map(R.bonusAfter)).toEqual([-1, 0, 1, 2])
  const p = R.newProfile()
  expect(R.bonusOpen(p, 0)).toBe(false)
  p.stars[3] = 1
  expect(R.bonusOpen(p, 0)).toBe(true)
  expect([R.applyBonus(p, 0, 200), R.applyBonus(p, 0, 300)]).toEqual([200, 60])
  expect(p).toMatchObject({ coins: 260, bonus: [300, 0, 0] })
  expect(R.applyBonus(p, 1, 0)).toBe(0)
  expect(R.readProfile({ bonus: [5, 'x'] }).bonus).toEqual([5, 0, 0])
})

test('every stage has helpers, and the powers go to enemies that can use them', () => {
  R.STAGES.forEach((s, i) => {
    expect(R.helpersIn(i).length).toBeGreaterThan(0)
    for (const h of R.helpersIn(i)) expect(R.balance.companion.styles).toHaveProperty(h)
    expect(R.shotStyle(s.id, 'sniper')).toBeUndefined()
    s.zones.forEach((_, z) => {
      const want = R.balance.enemy_powers.by_stage[s.id as 'enemy_hq'] ?? { fly: [0, 0, 0], vanish: [0, 0, 0] }
      const got = R.zoneRoster(i, z)
      for (const p of ['fly', 'vanish'] as const) expect(got.filter(e => e.power === p).length).toBe(want[p][z])
      expect(got.some(e => e.power && (e.alone || ['sniper', 'heavy'].includes(e.id)))).toBe(false)
    })
  })
})

test('the Companion unlocks when stage 2 is cleared', () => {
  const p = R.newProfile()
  R.applyClear(p, 0, run())
  expect(R.hasCompanion(p)).toBe(false)
  R.applyClear(p, 1, run())
  expect(R.hasCompanion(p)).toBe(true)
})

test('rosters match the walkthrough', () => {
  const totals = R.STAGES.map((s, i) => s.zones.flatMap((_, z) => R.zoneRoster(i, z)))
  expect(totals.map(t => t.length)).toEqual([12, 14, 16, 18, 19, 19, 19, 19, 22, 21, 24, 20])
  expect(totals.map(t => t.reduce((n, e) => n + R.enemyRules(e.id).hp, 0))).toEqual([12, 20, 30, 48, 51, 54, 60, 57, 56, 61, 60, 58])
  expect(totals.map(t => t.reduce((n, e) => n + R.enemyRules(e.id).coins, 0))).toEqual([60, 100, 170, 280, 300, 315, 355, 335, 320, 355, 350, 350])
  expect(R.zoneRoster(1, 1)[0]).toEqual({ id: 'gunner', alone: true })
  expect(R.zoneRoster(11, 1)[0]).toEqual({ id: 'heavy', alone: true })
  expect(R.zoneRoster(11, 2).some(e => e.id === 'heavy')).toBe(false)
})

test('a damaged save is repaired', () => {
  expect(R.readProfile({ coins: -5, stars: [9, 'x'], upgrades: { reload: 99 } })).toMatchObject({
    coins: 0, stars: [3, ...Array(11).fill(0)], upgrades: { reload: 3, max_health: 0 }, sound: true, guns: ['blaster'], gun: 'blaster', lights: true,
  })
  expect(R.readProfile({ guns: ['rapid', 'laser'], gun: 'laser' })).toMatchObject({ guns: ['blaster', 'rapid'], gun: 'blaster', chances: 3 })
  expect(R.readProfile({ chances: 1 }).chances).toBe(1)
  expect([{}, { muted: true }].map(p => R.readProfile(p).muted)).toEqual([false, true])
  expect(R.readProfile(undefined)).toEqual(R.newProfile())
})

test('every stage has a boss with an attack and lines short enough for a bubble', () => {
  const attacks = ['roll', 'lob', 'fall', 'charge', 'fan', 'parrot']
  let last = 0
  for (const s of STAGES) {
    const b = R.bossRules(s.id), t = R.TALK[s.id]
    expect(attacks).toContain(b.attack)
    expect(b.hp).toBeGreaterThan(last)
    last = b.hp
    expect(t.boss).toBeTruthy()
    for (const part of [t.before, t.after]) {
      expect(part.length).toBeGreaterThan(0)
      for (const l of part) expect(['hero', 'boss'].includes(l.who) && l.text.length <= 70).toBe(true)
    }
  }
})

test('progress from the older versions moves Enemy HQ to the end', () => {
  const p = R.readProfile({ stars: [3, 2, 1, 2, 3], best: [1, 2, 3, 4, 5] })
  expect(p).toMatchObject({ stars: [3, 2, 1, 2, 0, 0, 0, 0, 0, 0, 0, 3], best: [1, 2, 3, 4, 0, 0, 0, 0, 0, 0, 0, 5] })
  expect([4, 5, 10, 11].map(i => R.isOpen(p, i))).toEqual([true, false, false, true])
  const eight = R.readProfile({ stars: [3, 2, 1, 2, 1, 1, 2, 3] })
  expect(eight.stars).toEqual([3, 2, 1, 2, 1, 1, 2, 0, 0, 0, 0, 3])
  expect(R.isOpen(eight, 7)).toBe(true)
  expect(R.readProfile(p)).toEqual(p)
})

test('every zone can hold the enemies it lists', () => {
  expect(LAYOUT.length).toBe(STAGES.length)
  LAYOUT.forEach((l, i) => l.zones.forEach((spots, z) => {
    const roster = R.zoneRoster(i, z)
    if (roster.some(e => e.id === 'sniper')) expect(spots.some(s => s.up || KINDS[s.kind].h > 300)).toBe(true)
    if (roster.some(e => e.id === 'heavy')) expect(spots.some(s => s.kind === 'blast_doors')).toBe(true)
    for (const d of drumSpots(spots)) expect(d.x).toBeGreaterThan(450)
  }))
})

test('progress and runs survive in the database', async () => {
  const p = { ...R.newProfile(), coins: 77 }
  await saveProfile(p)
  expect(await loadProfile()).toEqual({ profile: p, saved: true })
  for (const s of [10, 30, 20]) await addRun(0, s, 1)
  expect((await topRuns(2)).map(r => r.score)).toEqual([30, 20])
})

test('a registered player is kept and awards follow the stages', () => {
  const p = R.newProfile()
  expect(R.readProfile({ ...p, player: { name: 'Ali', token: 'x' } }).player).toEqual({ name: 'Ali', token: 'x' })
  expect(R.readProfile({ ...p, player: { name: 5 } }).player).toBeNull()
  const names = () => R.AWARDS.filter(a => a.won(p)).map(a => a.name)
  expect(names()).toEqual([])
  p.stars.fill(2)
  expect(names()).toEqual(['First Raid', 'Hideout Hunter', 'HQ Captured'])
  p.stars.fill(3); p.bonus.fill(9)
  expect(names()).toHaveLength(5)
})
