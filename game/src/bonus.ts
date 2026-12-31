// The three bonus stages: a shooting gallery, a coin rush in the clouds and a treasure vault.
// They are ordinary play with the fight taken out: nothing can hurt the hero, and everything pays coins.
import Phaser from 'phaser'
import { charUrl, helperPicture, PIVOT, SCALE } from './art'
import { between, box, Enemy } from './foes'
import { Play, type PlayData } from './play'
import { balance, multiplier, type EnemyRules } from './rules'
import { FLOOR, VIEW_H } from './stages'
import { music, sfx, type Sfx } from './sound'

export type BonusId = 'bonus_funfair' | 'bonus_sky' | 'bonus_vault'
type Kind = 'target' | 'target_clown' | 'balloon' | 'golden_duck' | 'gem' | 'chest_parachute' | 'pinata' | 'safe' | 'piggy_bank' | 'coin' | 'drum'
type Rules = { hp: number; coins: number; size: number }
const RULES = balance.bonus.prizes as Record<Kind, Rules>
const SOUND: Partial<Record<Kind, Sfx>> = {
  target: 'target_hit', golden_duck: 'target_hit', balloon: 'balloon_pop', gem: 'gem', coin: 'coin', chest_parachute: 'chest_open', piggy_bank: 'piggy_burst',
}
const file = (k: string) => (k === 'coin' ? 'ui/coin' : k.startsWith('drum') ? `hideouts/${k}` : `bonus/${k}`)
const KINDS: Record<BonusId, string[]> = {
  bonus_funfair: ['target', 'target_clown', 'balloon', 'golden_duck'],
  bonus_sky: ['gem', 'chest_parachute'],
  bonus_vault: ['pinata', 'pinata_broken', 'safe', 'safe_broken', 'piggy_bank', 'piggy_bank_broken'],
}

/** Something to shoot or to catch. `move` returns false when it has left. */
class Prize extends Enemy {
  age = 0
  private at = { x: 0, y: 0 }
  constructor(s: Play, readonly kind: Kind, x: number, y: number, private move: (p: Prize, dt: number) => boolean) {
    super(s, 'parrot', false, { hp: RULES[kind].hp, points: 0, coins: RULES[kind].coins } as EnemyRules, 'hero')
    this.at = { x, y }
    this.state = 'exposed'
    this.arms.setVisible(false)
    this.img.setTexture(kind).setOrigin(0.5).setVisible(true).setDepth(kind === 'piggy_bank' ? 3 : 4)
    this.img.setScale(this.size / Math.max(this.img.width, this.img.height))
    this.shy = kind === 'target_clown'
  }
  get size() { return RULES[this.kind].size }
  get here() { return true }
  get door() { return true }
  get x() { return this.at.x }
  set x(v: number) { this.at.x = v }
  get y() { return this.at.y }
  set y(v: number) { this.at.y = v }
  get feet() { return this.at.y + this.size / 2 }
  get edge() { return this.at.y - this.size / 2 }
  get up() { return this.state === 'exposed' && this.s.seen(this.x) }
  hurtbox() { return box(this.x - this.img.displayWidth * 0.45, this.y - this.img.displayHeight * 0.45, this.img.displayWidth * 0.9, this.img.displayHeight * 0.9) }
  freeze() {}
  step(dt: number) {
    this.age += dt
    if (!this.move(this, dt)) this.leave()
    this.draw()
  }
  leave() {
    this.state = 'dead'
    this.strip()
    this.img.destroy()
  }
  draw() {
    if (this.state !== 'dead') this.img.setPosition(this.x + (this.hurt > 0 ? Math.sin(this.age * 90) * 4 : 0), this.y)
  }
}

export class Bonus extends Play {
  private id: BonusId = 'bonus_funfair'
  private left = 0
  private next = 0
  private flags: number[] = []
  private streak = 0
  private piggy: Prize | null = null
  private flyers: { img: Phaser.GameObjects.Image; style: 'zay-jetpack' | 'ibu-glider'; drop: number }[] = []

  constructor() { super('bonus') }

  init(d: PlayData & { bonus: BonusId }) {
    super.init(d)
    this.id = d.bonus
    this.left = balance.bonus.seconds
    this.next = 0.6
    this.flags = []
    this.streak = 0
    this.piggy = null
    this.flyers = []
  }

  protected pictures(want: Map<string, string>) {
    want.set(`bg-${this.id}`, `assets/art/backgrounds/${this.id}.webp`)
    want.set(`platform-${this.id}`, `assets/art/platforms/${this.id}.webp`)
    for (const k of ['coin', ...KINDS[this.id]]) want.set(k, `assets/art/${file(k)}.webp`)
    if (this.id === 'bonus_sky') for (const [style, poses] of [['zay-jetpack', 2], ['ibu-glider', 2]] as const)
      for (let i = 1; i <= poses; i++) { const p = helperPicture(style, `move-${i}`); want.set(p, charUrl(p)) }
  }
  protected get tune() { return 'bonus_loop' }

  protected scenery() {
    this.add.image(this.W / 2, VIEW_H / 2, `bg-${this.id}`).setDepth(-10).setScale(Math.max(this.W / this.textures.get(`bg-${this.id}`).getSourceImage().width, VIEW_H / this.textures.get(`bg-${this.id}`).getSourceImage().height))
    if (this.id !== 'bonus_sky') return
    // Each cloud is within a jump of the one before it.
    for (const [x, up] of [[330, 165], [560, 320], [800, 180], [1010, 340], [1160, 150]]) {
      const at = x + (this.W - 1280) * (x / 1280), y = FLOOR - up
      this.add.image(at, y - 6, `platform-${this.id}`).setOrigin(0.5, 0).setDisplaySize(190, 120).setDepth(0)
      this.ledges.push({ x: at, w: 180, y })
    }
  }

  protected startZone() {
    this.phase = 'fight'
    this.enemies = []
    this.bombs = 0
    this.charge = 0
    this.d.hooks.message(balance.bonus.stages.find(b => b.id === this.id)!.hint)
  }

  /** In the clouds the hero only catches things. */
  protected gun(dt: number) { if (this.id !== 'bonus_sky') super.gun(dt) }

  protected fight(dt: number) {
    this.left -= dt
    this.next -= dt
    for (const e of this.enemies) if (e.state !== 'dead') { e.hurt -= dt; e.step(dt) }
    this.enemies = this.enemies.filter(e => e.state !== 'dead')
    if (this.id === 'bonus_funfair') this.funfair()
    else if (this.id === 'bonus_sky') this.sky(dt)
    else this.vault()
    if (this.left > 0) return
    for (const e of this.enemies as Prize[]) e.leave()
    for (const f of this.flyers) f.img.destroy()
    this.enemies = []
    this.flyers = []
    this.phase = 'won'
    this.phaseT = 2.2
    music('stage_clear', false, 'dance_loop')
  }

  /** True once, when the clock has run for `t` seconds. */
  private at(t: number) {
    if (balance.bonus.seconds - this.left < t || this.flags.includes(t)) return false
    this.flags.push(t)
    return true
  }
  private add_(kind: Kind, x: number, y: number, move: (p: Prize, dt: number) => boolean) {
    const p = new Prize(this, kind, x, y, move)
    this.enemies.push(p)
    p.draw()
    return p
  }

  private funfair() {
    const { W } = this
    const slide = (kind: Kind, y: number, speed: number) => {
      const from = Math.random() < 0.5 ? 1 : -1
      const start = from > 0 ? W + 60 : W * 0.32
      this.add_(kind, start, y, (p, dt) => { p.x -= from * speed * dt; p.img.setFlipX(from > 0); return p.x > W * 0.3 && p.x < W + 80 })
    }
    if (this.at(11) || this.at(27)) slide('golden_duck', 250, 330)
    if (this.next > 0) return
    this.next = between(0.4, 0.75)
    const kind: Kind = Math.random() < 0.2 ? 'target_clown' : 'target'
    const roll = Math.random()
    if (roll < 0.45) slide(kind, Phaser.Utils.Array.GetRandom([230, 370]), between(150, 250))
    else if (roll < 0.75) {
      // Pops up, waits, and drops again.
      const x = between(W * 0.36, W - 90)
      if (this.enemies.some(e => Math.abs(e.x - x) < 90 && e.feet > 480)) return
      this.add_(kind, x, 640, p => { p.y = 640 - 125 * Math.min(1, p.age * 5, Math.max(0, (1.9 - p.age) * 5)); return p.age < 1.9 })
    } else this.add_('balloon', between(W * 0.36, W - 90), 660, (p, dt) => { p.y -= 130 * dt; p.x += Math.sin(p.age * 3) * 40 * dt; return p.y > -60 })
  }

  private sky(dt: number) {
    if (this.at(9) || this.at(25)) (['zay-jetpack', 'ibu-glider'] as const).forEach((style, i) => {
      const img = this.add.image(-80 - i * 260, 230, helperPicture(style, 'move-1')).setOrigin(PIVOT.x, PIVOT.y).setScale(SCALE).setDepth(8)
      this.flyers.push({ img, style, drop: 0.3 })
      if (!i) sfx('combo', 1.3)
    })
    this.flyers = this.flyers.filter(f => {
      f.img.x += 300 * dt
      f.img.setTexture(helperPicture(f.style, `move-${(Math.floor(this.left * 5) % 2) + 1}`))
      if ((f.drop -= dt) <= 0 && this.seen(f.img.x)) { f.drop = 0.42; this.falls(Math.random() < 0.3 ? 'gem' : 'coin', f.img.x, 230) }
      if (f.img.x < this.W + 90) return true
      f.img.destroy()
      return false
    })
    if (this.next <= 0) {
      this.next = between(0.45, 0.8)
      const roll = Math.random()
      this.falls(roll < 0.08 ? 'chest_parachute' : roll < 0.28 ? 'gem' : 'coin', between(90, this.W - 90), -50)
    }
    const hero = this.heroBox()
    for (const e of this.enemies as Prize[]) if (e.state !== 'dead' && Phaser.Geom.Rectangle.Overlaps(hero, e.hurtbox())) this.win(e)
  }

  private falls(kind: Kind, x: number, y: number) {
    let rest = 0
    this.add_(kind, x, y, (p, dt) => {
      const floor = FLOOR - p.size / 2
      p.y = Math.min(floor, p.y + (kind === 'chest_parachute' ? 120 : 170) * dt)
      if (p.y < floor) p.x += Math.sin(p.age * 2.4) * 45 * dt
      else rest += dt
      return rest < 2.5
    })
  }

  /** Where the middle of a picture goes for its feet to be on the ground. Spilled sweets and coins fill the space below the feet. */
  private standing(kind: Kind) {
    const { width, height } = this.textures.get(kind).getSourceImage()
    const feet = ({ safe: 266 / 295, piggy_bank: 655 / 664 } as Partial<Record<Kind, number>>)[kind] ?? 1
    return FLOOR + 6 - (feet - 0.5) * height * RULES[kind].size / Math.max(width, height)
  }

  private vault() {
    if (!this.piggy && this.left <= 15) {
      for (const e of this.enemies as Prize[]) e.leave()
      this.enemies = []
      const y = this.standing('piggy_bank')
      this.piggy = this.add_('piggy_bank', this.W * 0.68, -200, (p, dt) => { p.y = Math.min(y, p.y + 900 * dt); return true })
      this.d.hooks.message('Break the piggy bank!')
      sfx('heavy_step', 0.6)
    }
    if (this.piggy) { if (this.piggy.state === 'dead') this.left = Math.min(this.left, 1); return }
    if (this.enemies.length || this.next > 0) return
    // A fresh set drops in once the last one is smashed.
    const kinds: [Kind, number][] = [['drum', 0.4], ['safe', 0.56], ['drum', 0.72], ['safe', 0.88]]
    for (const [kind, x] of kinds) {
      const floor = this.standing(kind)
      this.add_(kind, this.W * x, -100, (p, dt) => { p.y = Math.min(floor, p.y + 1100 * dt); return true })
    }
    for (const x of [0.48, 0.8]) this.add_('pinata', this.W * x, 250, p => { p.x = this.W * x + Math.sin(p.age * 1.8) * 55; return true })
  }

  /** Every hit in the bonus stages comes through here instead of the fight's own rules. */
  hitEnemy(e: Enemy, damage: number) {
    const p = e as Prize
    if (p.state === 'dead') return
    p.hp -= damage
    p.hurt = 0.14
    this.burst(p.x, p.y, 'spark', 0.18)
    if (p.kind === 'target_clown') {
      this.streak = 0
      this.pop(p.x, p.y - 60, 'Oops!', '#ff8a7a', 40)
      sfx('ui_locked')
      return p.leave()
    }
    if (p.kind === 'piggy_bank' && p.hp > 0) { this.pay(balance.bonus.piggy_hit, p.x + between(-90, 90), p.y - 90); return sfx('enemy_hit') }
    if (p.hp <= 0) this.win(p)
    else sfx('enemy_hit')
  }

  private win(p: Prize) {
    if (this.id === 'bonus_funfair' && multiplier(++this.streak) > multiplier(this.streak - 1)) sfx('combo', 1.2)
    this.pay(p.rules.coins * multiplier(this.streak), p.x, p.y)
    sfx(SOUND[p.kind] ?? 'shield_break')
    const broken = p.kind === 'drum' ? 'drum_open' : `${p.kind}_broken`
    if (this.textures.exists(broken)) {
      const img = this.add.image(p.x, p.y, broken).setDepth(3)
      img.setScale(p.size / Math.max(img.width, img.height))
      this.tweens.add({ targets: img, alpha: 0, delay: 500, duration: 400, onComplete: () => img.destroy() })
    }
    if (p.kind === 'piggy_bank') this.cameras.main.shake(300, 0.006)
    p.leave()
  }

  private pay(coins: number, x: number, y: number) {
    this.run.score += coins
    this.pop(x, y - 30, `+${coins}`, '#ffd23f', 34)
    for (let i = 0; i < Math.min(12, coins); i++) {
      const img = this.add.image(x, y, 'coin').setDepth(9)
      img.setScale(30 / img.width)
      this.tweens.add({ targets: img, x: x + between(-120, 120), duration: 600 })
      this.tweens.add({ targets: img, y: { value: y + 170, ease: 'Back.In' }, alpha: { value: 0, delay: 350, duration: 250 }, duration: 600, onComplete: () => img.destroy() })
    }
  }

  protected readout() {
    const { name } = balance.bonus.stages.find(b => b.id === this.id)!
    const t = Math.max(0, Math.ceil(this.left))
    return { ...super.readout(), combo: multiplier(this.streak), ally: null, bonus: this.id === 'bonus_sky' ? 'catch' as const : 'shoot' as const, boss: this.phase === 'fight' ? { name: `${name}: ${t} s`, hp: t, full: balance.bonus.seconds } : null }
  }
}
