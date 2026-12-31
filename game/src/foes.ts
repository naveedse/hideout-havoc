// Everyone who fights the hero: the enemies in the hideouts, the bosses and the pirate's parrots.
import Phaser from 'phaser'
import { armsFor, bodyShoulder, bossLook, hasPicture, lookFor, PIVOT, picture, SCALE, type Arms } from './art'
import type { Box, Hideout, Play, Point } from './play'
import { balance, bossRules, enemyRules, type BossRules, type EnemyId, type EnemyRules, type FoeId } from './rules'
import { FLOOR } from './stages'
import { sfx } from './sound'

export const FEET_TO_HEAD = 130

/** Where a gun's muzzle is, and the angle that sends a shot from there exactly through `to`. */
export function aimArms(shoulder: Point, arms: Arms, scale: number, to: Point | number, face: number) {
  const muzzle = (a: number) => {
    const x = arms.reach * scale, y = arms.rise * scale * face
    return { x: shoulder.x + Math.cos(a) * x - Math.sin(a) * y, y: shoulder.y + Math.sin(a) * x + Math.cos(a) * y }
  }
  if (typeof to === 'number') return { angle: to, muzzle: muzzle(to) }
  // The barrel sits a little above or below the shoulder, so a straight line from the shoulder would miss.
  const dx = to.x - shoulder.x, dy = to.y - shoulder.y
  const angle = Math.atan2(dy, dx) - Math.asin(Phaser.Math.Clamp((arms.rise * scale * face) / Math.max(1, Math.hypot(dx, dy)), -1, 1))
  return { angle, muzzle: muzzle(angle) }
}

export const between = (a: number, b: number) => a + Math.random() * (b - a)
export const box = (x: number, y: number, w: number, h: number) => new Phaser.Geom.Rectangle(x, y, w, h)

export class Enemy {
  rules: EnemyRules
  hp: number
  /** `gone`: it has vanished and is on its way to another hideout. */
  state: 'waiting' | 'hidden' | 'warn' | 'exposed' | 'retreat' | 'gone' | 'dead' = 'waiting'
  t = 0
  rise = 0
  shots = 0
  shotAt = 0
  flash = 0
  lock: { x: number; y: number } | null = null
  home: Hideout | null = null
  img: Phaser.GameObjects.Image
  arms: Phaser.GameObjects.Image
  look: string
  /** Seconds it still can't move or shoot. */
  stun = 0
  vanishes = false
  /** Aim help never bends toward it. */
  shy = false
  private marked = false
  protected trap: Phaser.GameObjects.Image | null = null
  aim = { angle: Math.PI, muzzle: { x: 0, y: 0 } }

  constructor(public s: Play, public id: FoeId, public alone: boolean, rules?: EnemyRules, look?: string) {
    this.rules = rules ?? enemyRules(id as EnemyId)
    this.hp = this.rules.hp
    this.look = look ?? lookFor(id as EnemyId, s.stageId)
    this.img = s.add.image(0, 0, picture(this.look, 'alert')).setOrigin(PIVOT.x, PIVOT.y).setVisible(false)
    this.arms = s.add.image(0, 0, picture(this.look, 'alert')).setVisible(false)
  }

  get scale(): number { return SCALE * (this.id === 'heavy' ? 1.23 : 1) }
  /** On the field, rather than waiting for a free hideout. */
  get here(): boolean { return !!this.home }
  get door(): boolean { return this.home!.kind.mode === 'door' }
  /** Height of the line the enemy shows above. */
  get edge(): number {
    const { kind, base } = this.home!
    return base - (kind.lip ?? kind.h)
  }
  get x(): number { return this.home!.x }
  get feet(): number { return this.door ? this.home!.base : this.edge + FEET_TO_HEAD + 10 - 95 * this.rise }
  get up(): boolean { return (this.state === 'exposed' || this.state === 'retreat' || this.state === 'warn') && this.rise > 0.5 }
  get facing(): number { return this.s.hero.x < this.x ? -1 : 1 }
  get armed(): boolean { return this.hurt <= 0 && (this.state === 'exposed' || (this.state === 'warn' && this.id === 'sniper')) }
  takeAim() {
    const k = this.scale
    const at = bodyShoulder(this.look, this.body)
    const shoulder = { x: this.x - this.facing * at.x * k, y: this.feet + at.y * k }
    this.aim = aimArms(shoulder, armsFor(this.look), k, this.lock ?? this.s.heroCentre(), this.facing)
    return shoulder
  }
  get body(): string { return this.id === 'shield_trooper' && this.hp <= rulesShieldLeft(this.rules) ? 'body-aim-broken' : 'body-aim' }
  /** The picture it falls with. */
  get fallen(): string { return picture(this.look, 'defeated') }
  hurtbox(): Box {
    if (this.door) return box(this.x - 50, this.feet - 155, 100, 155)
    const top = this.feet - FEET_TO_HEAD + 5
    return box(this.x - 36, top, 72, Math.max(0, this.edge - top) + 8)
  }

  enter(h: Hideout) {
    this.settle(h)
    this.hide()
  }

  private settle(h: Hideout) {
    this.home = h
    h.enemy = this
    this.img.setDepth(h.kind.mode === 'behind' ? 1 : 3)
  }

  hide() {
    this.state = 'hidden'
    this.t = between(this.rules.hidden_s[0], this.rules.hidden_s[1])
    this.lock = null
  }

  /** Holds it still in the open for a moment. */
  freeze(seconds: number, bubble: boolean) {
    if (this.state !== 'exposed') return
    this.stun = Math.max(this.stun, seconds)
    if (bubble) this.trap ??= this.s.add.image(0, 0, 'bubble').setDepth(8.5)
    else this.s.pop(this.x, this.feet - 165, '★ ★ ★', '#ffd23f', 30)
  }

  /** Counts down a freeze. True while it lasts. */
  protected frozen(dt: number) {
    if (this.stun <= 0) return false
    this.stun -= dt
    const b = this.hurtbox()
    this.trap?.setPosition(b.centerX, b.centerY).setDisplaySize(150, 150)
    if (this.stun <= 0) { this.trap?.destroy(); this.trap = null }
    return true
  }

  /** Takes away everything but the body, which falls. */
  strip() {
    this.arms.destroy()
    this.trap?.destroy()
  }

  private vanish() {
    sfx('enemy_vanish')
    const { s } = this
    s.puff(this.x, this.feet - 70)
    const to = s.freeHideout(this) ?? this.home!
    this.home!.enemy = null
    this.home!.img.x = this.home!.x
    this.settle(to)
    this.state = 'gone'
    this.t = balance.enemy_powers.gone_s
    this.rise = 0
    this.marked = false
  }

  /** Its hideout is gone: it runs to another one. */
  flee() {
    this.home!.enemy = null
    this.home = null
    this.state = 'waiting'
    this.rise = 0
    this.lock = null
    this.img.setVisible(false)
    this.arms.setVisible(false)
  }

  step(dt: number) {
    const { s, rules } = this
    if (this.frozen(dt)) return this.draw()
    this.t -= dt
    this.flash -= dt
    if (this.state === 'hidden' && this.t <= 0 && s.exposed() < s.maxExposed) {
      this.state = 'warn'
      this.t = rules.warn_s
      sfx(this.id === 'sniper' ? 'sniper_charge' : this.id === 'heavy' ? 'heavy_step' : 'enemy_popup')
      s.pop(this.x, this.edge - (this.door ? 20 : 60), '!', '#ffd23f', 44)
      s.light(this.x, this.edge - 40, 0xff3020, 190, rules.warn_s, 0.5)
    } else if (this.state === 'warn' && this.t <= 0) {
      this.state = 'exposed'
      this.t = rules.exposed_s
      this.shots = 0
      this.shotAt = rules.exposed_s - balance.fire_delay_s
      if (this.id === 'sniper') { this.lock = s.heroCentre(); sfx('enemy_popup') }
    } else if (this.state === 'exposed') {
      if (this.shots < rules.shots && this.t <= this.shotAt) {
        this.shots++
        this.shotAt -= rules.interval_s
        this.takeAim()
        s.enemyFire(this)
        this.flash = 0.12
        this.lock = null
      }
      if (this.vanishes && this.shots === rules.shots) this.t = Math.min(this.t, 0.7)
      if (this.t <= 0) { if (this.vanishes) this.vanish(); else this.state = 'retreat' }
    } else if (this.state === 'gone') {
      const { mark_s } = balance.enemy_powers
      if (!this.marked && this.t <= mark_s) {
        this.marked = true
        s.omen(this.x, this.edge - 45, mark_s)
        sfx('enemy_appear')
      }
      if (this.t <= 0) {
        this.state = 'exposed'
        this.t = rules.exposed_s
        this.shots = 0
        this.shotAt = rules.exposed_s - balance.fire_delay_s
        this.rise = 1
        s.puff(this.x, this.feet - 70)
      }
    } else if (this.state === 'retreat' && this.rise === 0) this.hide()

    const target = this.state === 'exposed' ? 1 : this.state === 'warn' && !this.door ? 0.3 : 0
    this.rise += Phaser.Math.Clamp(target - this.rise, -dt * 5, dt * 7)
    this.draw()
  }

  pose(): string {
    if (this.state === 'dead') return 'defeated'
    if (this.hurt > 0) return 'hit'
    if (this.state === 'hidden') return this.id === 'heavy' ? 'idle' : 'hide'
    if (this.id === 'shield_trooper') return this.hp <= rulesShieldLeft(this.rules) ? 'shield-broken' : this.flash > 0 ? 'fire' : 'alert'
    if (this.state === 'warn') return this.id === 'heavy' ? 'idle' : 'alert'
    return this.flash > 0 && this.id !== 'sniper' ? 'fire' : 'aim'
  }
  hurt = 0

  draw() {
    const h = this.home!
    const warnShake = this.state === 'warn' ? Math.sin(this.t * 55) * 4 : 0
    h.img.x = h.x + warnShake
    const armed = this.armed
    this.img
      .setTexture(picture(this.look, armed ? this.body : this.pose()))
      .setPosition(this.x, this.feet)
      .setScale(this.scale)
      .setFlipX(this.facing > 0)
      .setVisible(this.rise > 0.02)
    if (this.door) this.img.setAlpha(this.rise)
    else this.crop()
    const shoulder = this.takeAim()
    this.arms.setVisible(armed)
    if (!armed) return
    // Fully up, the gun reaches over the edge of the hideout, so it is drawn in front of it.
    placeArms(this.arms.setTexture(picture(this.look, 'arms')).setAlpha(this.door ? this.rise : 1).setDepth(this.rise > 0.85 ? 3 : this.img.depth), armsFor(this.look), shoulder, this.scale, this.aim.angle, -1)
  }

  /** Cuts the picture off just below the edge it stands behind, so no boots stick out at the sides. */
  crop(): void {
    const cut = this.edge + (this.home!.kind.mode === 'behind' ? 16 : 0)
    this.img.setCrop(0, 0, 500, Math.max(0, (cut - this.feet) / this.scale + 360 * PIVOT.y))
  }
}

/** `drawn` is the way the picture points: 1 for the hero, who faces right, and -1 for enemies. */
export function placeArms(img: Phaser.GameObjects.Image, a: Arms, shoulder: Point, scale: number, angle: number, drawn: 1 | -1) {
  const left = Math.cos(angle) < 0
  img.setOrigin(a.originX, a.originY).setPosition(shoulder.x, shoulder.y)
    // A negative scale mirrors around the shoulder. setFlipX would mirror around the middle of the picture.
    .setScale(left === drawn > 0 ? -scale : scale, scale).setRotation(left ? angle - Math.PI : angle)
}

export const rulesShieldLeft = (r: EnemyRules) => r.hp - ((r as { shield_hp?: number }).shield_hp ?? 0)

/**
 * A stage's boss. It stands in the open, so it can be hit for the whole fight, and takes turns between
 * a burst from its gun and its own special attack, which always gives a warning first.
 */
export class Boss extends Enemy {
  declare rules: BossRules
  act: 'enter' | 'talk' | 'rest' | 'shoot' | 'warn' | 'charge' | 'dead' = 'enter'
  speaking = false
  private at: number
  private goal: number
  private turn = 0
  private way = -1

  constructor(s: Play) {
    super(s, 'boss', false, bossRules(s.stageId), bossLook(s.stageId))
    this.state = 'hidden'
    this.rise = 1
    this.at = s.camX + s.W + 130
    this.goal = s.camX + s.W * 0.74
    this.img.setVisible(true).setDepth(4.1)
  }

  get scale() { return SCALE * 1.23 }
  get here() { return true }
  get door() { return true }
  get x() { return this.at }
  get feet() { return FLOOR - this.s.lift }
  get edge() { return this.feet - 160 }
  get up() { return this.state === 'exposed' }
  get facing() { return this.act === 'charge' ? this.way : super.facing }
  get armed() { return this.hurt <= 0 && this.act === 'shoot' }
  get body() { return 'body-aim' }
  hurtbox() { return box(this.x - 48, this.feet - 156, 96, 156) }
  /** Too strong to hold. */
  freeze() {}

  /** The talking is over, or the hero is back on his feet. */
  begin() {
    this.state = 'exposed'
    this.rest()
  }

  private rest() {
    const { rest_s } = balance.boss
    this.act = 'rest'
    this.t = between(rest_s[0], rest_s[1])
    this.goal = this.s.camX + this.s.W * between(0.56, 0.86)
  }

  step(dt: number) {
    const { s, rules } = this
    this.t -= dt
    this.flash -= dt
    const walk = (speed: number) => {
      const gap = this.goal - this.at
      this.at += Math.sign(gap) * Math.min(Math.abs(gap), speed * dt)
      return this.at === this.goal
    }
    if (this.act === 'enter' && walk(280)) {
      this.act = 'talk'
      s.talk('before')
    } else if (this.act === 'rest' && walk(170) && this.t <= 0) {
      this.act = ++this.turn % 2 ? 'warn' : 'shoot'
      this.shots = 0
      this.shotAt = this.act === 'shoot' ? -0.4 : 0
      this.t = this.act === 'warn' ? balance.boss.warn_s : 0
      if (this.act === 'warn') {
        sfx('sniper_charge', 0.7)
        s.pop(this.x, this.feet - 175, '!', '#ffd23f', 60)
        s.light(this.x, this.feet - 80, 0xff3020, 260, balance.boss.warn_s, 0.5)
      }
    } else if (this.act === 'shoot' && this.t <= this.shotAt) {
      if (this.shots === rules.shots) this.rest()
      else {
        this.shots++
        this.shotAt -= rules.interval_s
        this.takeAim()
        s.enemyFire(this)
        this.flash = 0.12
      }
    } else if (this.act === 'warn' && this.t <= 0) {
      this.rest()
      this.special()
    } else if (this.act === 'charge') {
      this.at += this.way * 760 * dt
      if (Phaser.Geom.Rectangle.Overlaps(box(this.at - 38, this.feet - 88, 76, 88), s.heroBox())) s.strike(rules.special_damage)
      if (this.way < 0 && this.at < s.camX + 60) this.way = 1
      if (this.way > 0 && this.at > this.goal) this.rest()
    }
    this.draw()
  }

  private special() {
    const { s, rules } = this
    const damage = rules.special_damage
    const hero = s.hero.x
    const hand = { x: this.x + this.facing * 50, y: this.feet - 130 }
    switch (rules.attack) {
      case 'roll':
        return s.toss({ x: this.x + this.facing * 60, y: FLOOR - 32, vx: this.facing * 430, r: 32, damage })
      case 'lob':
        for (const [i, off] of [0, between(0.4, 1) < 0.7 ? 190 : -190].entries()) {
          // Thrown so that it comes down on the marked spot after `time` seconds.
          const time = 1.05 + i * 0.35, g = 1500, x = s.inside(hero + off)
          s.toss({ ...hand, vx: (x - hand.x) / time, vy: (FLOOR - 26 - hand.y) / time - (g * time) / 2, g, r: 28, damage, blast: 95, mark: x })
        }
        return
      case 'fall':
        for (let i = 0; i < 4; i++) {
          const x = s.inside(i ? hero + between(-330, 330) : hero)
          s.toss({ x, y: -60, vy: 950, r: 30, damage, blast: 60, mark: x, wait: 0.75 + i * 0.22 })
        }
        return
      case 'charge':
        this.act = 'charge'
        this.way = -1
        return sfx('heavy_step', 1.2)
      case 'fan': {
        const aim = Math.atan2(s.heroCentre().y - hand.y, hero - hand.x)
        for (let i = -2; i <= 2; i++) s.fling(hand, aim + i * 0.13, 420, damage)
        return
      }
      case 'parrot':
        return s.sendParrots()
    }
  }

  pose() {
    if (this.act === 'dead') return 'defeated'
    if (this.hurt > 0) return 'hit'
    return this.speaking ? 'talk' : this.act === 'warn' || this.act === 'charge' ? 'special' : 'idle'
  }

  draw() {
    const { armed } = this
    const walking = this.act === 'charge' || ((this.act === 'enter' || this.act === 'rest') && this.at !== this.goal)
    const name = armed ? this.body : this.pose()
    // The Heavy, who also stands in for a boss without pictures, has no pose for talking or for a special.
    const own = hasPicture(`${this.look}/${name}`) ? name : { talk: 'idle', special: 'aim' }[name] ?? name
    this.img
      .setTexture(picture(this.look, own))
      .setPosition(this.x + (this.act === 'warn' ? Math.sin(this.t * 50) * 4 : 0), this.feet - (walking ? Math.abs(Math.sin(this.at / 26)) * 9 : 0))
      .setScale(this.scale)
      .setFlipX(this.facing > 0)
    const shoulder = this.takeAim()
    this.arms.setVisible(armed)
    if (armed) placeArms(this.arms.setTexture(picture(this.look, 'arms')).setDepth(4.15), armsFor(this.look), shoulder, this.scale, this.aim.angle, -1)
  }
}

/** The pirate captain's parrot, which drops feathers from above, or one of the small ones it calls, which swoop. */
export class Parrot extends Enemy {
  private p: Point
  private dive: { from: Point; to: number; low: number; k: number } | null = null
  private age = between(0, 6)

  constructor(s: Play, readonly small: boolean, from: Point) {
    const b = balance.parrot
    super(s, 'parrot', false, {
      hp: small ? b.helper_hp : b.hp, points: small ? b.helper_points : b.points, coins: b.coins, damage: small ? b.helper_damage : b.damage,
    } as EnemyRules, 'parrot')
    this.p = { ...from }
    this.state = 'exposed'
    this.rise = 1
    this.t = between(1, 2)
    this.img.setOrigin(0.5).setDepth(8).setVisible(true)
  }
  freeze() {}

  get here() { return true }
  get door() { return true }
  get x() { return this.p.x }
  get feet() { return this.p.y + 40 }
  get edge() { return this.p.y - 30 }
  get up() { return this.state === 'exposed' }
  get armed() { return false }
  get fallen() { return 'parrot/hit' }
  hurtbox() {
    const r = this.small ? 24 : 36
    return box(this.p.x - r, this.p.y - r, r * 2, r * 2)
  }

  step(dt: number) {
    const { s, p } = this
    this.t -= dt
    this.age += dt
    this.flash -= dt
    if (this.dive) {
      const d = this.dive
      d.k = Math.min(1, d.k + dt / 1.5)
      p.x = d.from.x + (d.to - d.from.x) * d.k
      p.y = d.from.y + (d.low - d.from.y) * Math.sin(Math.PI * d.k)
      if (Phaser.Geom.Rectangle.Overlaps(this.hurtbox(), s.heroBox())) s.strike(this.rules.damage)
      if (d.k === 1) { this.dive = null; this.t = between(1, 1.9) }
    } else {
      const to = { x: s.camX + s.W * (0.52 + 0.32 * Math.sin(this.age * 0.8)), y: (this.small ? 250 : 215) + 45 * Math.sin(this.age * 2.1) }
      p.x += (to.x - p.x) * Math.min(1, dt * 2)
      p.y += (to.y - p.y) * Math.min(1, dt * 2)
      if (this.t <= 0 && this.small) {
        // Low enough to hit a standing hero and high enough to pass over one who ducks.
        const { x, y } = s.hero
        this.dive = { from: { ...p }, to: s.inside(2 * x - p.x), low: y - 96, k: 0 }
        s.pop(p.x, p.y - 40, '!', '#ffd23f', 40)
        sfx('parrot_squawk', 1.4)
      } else if (this.t <= 0) {
        this.t = balance.parrot.feather_every_s
        this.flash = 0.25
        const at = s.heroCentre()
        s.fling(p, Math.atan2(at.y - p.y, at.x - p.x), 360, this.rules.damage, 'feather')
      }
    }
    this.draw()
  }

  draw() {
    const pose = this.hurt > 0 ? 'hit' : this.dive || this.flash > 0 ? 'attack' : `fly-${(Math.floor(this.age * 8) % 2) + 1}`
    this.img.setTexture(`parrot/${pose}`).setPosition(this.p.x, this.p.y).setFlipX((this.dive ? this.dive.to > this.dive.from.x : this.facing > 0))
    this.img.setScale(SCALE * (this.small ? 0.42 : 0.7))
  }
}

/** Size of the jetpack beside an enemy. */
const PACK = 0.44

/** An enemy with a jetpack. It has no hideout, so it can be hit all the time, and it warns before every burst. */
export class Flyer extends Enemy {
  private p: Point
  private age = between(0, 6)
  private warned = false
  private pack: Phaser.GameObjects.Image
  private flame: Phaser.GameObjects.Image

  constructor(s: Play, id: EnemyId) {
    super(s, id, false)
    this.p = { x: 0, y: 0 }
    this.flame = s.add.image(0, 0, 'jetpack_flame').setOrigin(0.5, 0).setVisible(false)
    this.pack = s.add.image(0, 0, 'jetpack').setVisible(false).setScale(PACK)
  }

  get here() { return this.state !== 'waiting' }
  get door() { return true }
  get x() { return this.p.x }
  get feet() { return this.p.y }
  get edge() { return this.p.y - FEET_TO_HEAD }
  get up() { return this.state === 'exposed' && this.s.seen(this.x) }
  get armed() { return this.hurt <= 0 && this.stun <= 0 }
  hurtbox() { return box(this.x - 38, this.feet - 135, 76, 130) }

  launch() {
    this.p = { x: this.s.camX + this.s.W + 80, y: 300 }
    this.state = 'exposed'
    this.rise = 1
    this.t = balance.enemy_powers.fly_every_s
    this.img.setDepth(7).setVisible(true)
    this.arms.setDepth(7.2)
    this.flame.setDepth(6.8).setVisible(true)
    this.pack.setDepth(6.9).setVisible(true)
    sfx('enemy_popup', 0.8)
  }

  strip() {
    super.strip()
    this.pack.destroy()
    this.flame.destroy()
  }

  step(dt: number) {
    const { s, p, rules } = this
    if (this.frozen(dt)) return this.draw()
    this.age += dt
    this.t -= dt
    this.flash -= dt
    // The jetpack holds it higher than any hideout on the ground.
    const to = { x: s.camX + s.W * (0.66 + 0.22 * Math.sin(this.age * 0.8)), y: 335 + 45 * Math.sin(this.age * 1.7) }
    p.x += (to.x - p.x) * Math.min(1, dt * 1.6)
    p.y += (to.y - p.y) * Math.min(1, dt * 1.6)
    if (!this.warned && this.t <= rules.warn_s) {
      this.warned = true
      s.pop(p.x, p.y - 160, '!', '#ffd23f', 44)
      s.light(p.x, p.y - 80, 0xff3020, 190, rules.warn_s, 0.5)
    }
    if (this.t <= 0) {
      this.takeAim()
      s.enemyFire(this)
      this.flash = 0.12
      const done = ++this.shots >= rules.shots
      this.t = done ? balance.enemy_powers.fly_every_s : rules.interval_s
      if (done) { this.shots = 0; this.warned = false }
    }
    this.draw()
  }

  draw() {
    const { armed, look } = this
    this.img.setTexture(picture(look, armed ? this.body : 'hit')).setPosition(this.x, this.feet).setScale(this.scale).setFlipX(this.facing > 0)
    const back = { x: this.x - this.facing * 34, y: this.feet - 66 }
    this.pack.setPosition(back.x, back.y).setFlipX(this.facing > 0)
    // The nozzles, 97 across and 160 down on the 165 x 170 picture.
    this.flame.setPosition(back.x - this.facing * 14 * PACK, back.y + 75 * PACK).setScale(PACK, PACK * (0.8 + 0.2 * Math.sin(this.age * 14)))
    const shoulder = this.takeAim()
    this.arms.setVisible(armed)
    if (armed) placeArms(this.arms.setTexture(picture(look, 'arms')), armsFor(look), shoulder, this.scale, this.aim.angle, -1)
  }
}
