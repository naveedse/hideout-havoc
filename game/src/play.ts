import Phaser from 'phaser'
import { armsFor, bodyShoulder, bossLook, charUrl, closedPack, danceSteps, hasPicture, heroLook, lookFor, openPack, PIVOT, picture, picturesOf, SCALE } from './art'
import { Helper } from './helpers'
import {
  balance, drumContents, GUNS, hasCompanion, helpersIn, gunStats, maxHealth, multiplier, shotStyle, STAGES, TALK, zoneRoster,
  type EnemyId, type GunId, type Line, type Loot, type Profile, type RunResult, type ShotStyle,
} from './rules'
import { BULLET_SPEED, drumSpots, FLOOR, HERO, isHigh, KINDS, LAYOUT, LIFT, PLATFORM, VIEW_H, type Kind, type KindId, type Spot } from './stages'
import { aimArms, between, Boss, box, Enemy, FEET_TO_HEAD as TALL, Flyer, Parrot, placeArms, rulesShieldLeft } from './foes'
import { audioUrl, duckMusic, engine, jetpack, lowHealth, music, sfx, voice } from './sound'

const FONT = { fontFamily: 'Lilita One', color: '#ffffff', stroke: '#14182b', strokeThickness: 7 }

/** Written by the on-screen sticks, mouse and keyboard; read once per step. */
export const input = {
  move: 0, duck: false, fire: false, jump: false, reload: false, swap: false, ally: false, bomb: false,
  next: false, // a tap while someone is talking
  angle: null as number | null, // from the aim stick
  pointer: null as { x: number; y: number } | null, // from a mouse, in view units
}
export const resetInput = () =>
  Object.assign(input, { move: 0, duck: false, fire: false, jump: false, reload: false, swap: false, ally: false, bomb: false, next: false, angle: null })

export type Hud = {
  health: number; maxHealth: number; score: number; combo: number; coins: number
  ammo: number; magazine: number; reloading: boolean; power: number
  gun: GunId; guns: number; chances: number
  bombs: number
  /** The helpers' charge from 0 to 1, or null while the power is locked. */
  ally: number | null; allyHere: boolean
  boss: { name: string; hp: number; full: number } | null
  /** In a bonus stage only the coins and the clock count. In one that is all catching, the gun is hidden too. */
  bonus: false | 'shoot' | 'catch'
}
/** A line in a speech bubble. x and y are the top of the speaker's head, in view units. */
export type Bubble = Line & { name: string; x: number; y: number }
export type Hooks = {
  /** How much of the stage has loaded, 0 to 1, and then that it is about to start. */
  loading(share: number): void
  ready(): void
  hud(h: Hud): void
  message(text: string): void
  say(b: Bubble | null): void
  go(on: boolean): void
  hurt(): void
  zoneCleared(): void
  down(r: RunResult): void
  clear(r: RunResult): void
}
export type PlayData = { stage: number; profile: Profile; hooks: Hooks; view: { w: number; k: number } }

/** Anything that can be shot to pieces. `hp` is Infinity for pieces that never break. */
type Block = { name: KindId | 'drum'; x: number; base: number; w: number; h: number; img: Phaser.GameObjects.Image; hp: number; full: number; broken: boolean; loot?: Loot; glow?: Phaser.GameObjects.Image }
export type Hideout = Block & { spot: Spot; kind: Kind; enemy: Enemy | null }
type Ledge = { x: number; w: number; y: number; on?: Block }
export type Point = { x: number; y: number }
/** One pull of the trigger. Several pellets still count as one shot. */
type Shot = { target: Enemy | null; goal: Block | null; hit: boolean; free: boolean; left: number }
type Bullet = {
  img: Phaser.GameObjects.Image; x: number; y: number; vx: number; vy: number
  hero: boolean; damage: number; splash: number; shot: Shot | null; style?: ShotStyle
}
/** Something a boss throws, rolls or drops. `mark` is the spot on the ground that warns where it lands. */
type Hazard = { x: number; y: number; vx: number; vy: number; g: number; r: number; damage: number; blast: number; wait: number; img: Phaser.GameObjects.Image; mark: Phaser.GameObjects.Image | null }
type Toss = { x: number; y: number; vx?: number; vy?: number; g?: number; r: number; damage: number; blast?: number; wait?: number; mark?: number }
type Pickup = { img: Phaser.GameObjects.Image; kind: Exclude<Loot, 'gun'> | GunId; x: number; base: number }
export type Box = Phaser.Geom.Rectangle

/** The pictures, by name and address, and the spoken lines that a stage needs besides the hero's own pictures. */
export function stageFiles(stage: number) {
  const id = STAGES[stage].id
  const pictures = new Map<string, string>()
  const art = (key: string, path: string) => pictures.set(key, `assets/art/${path}.webp`)
  art(`bg-${id}`, `backgrounds/${id}`)
  art(`platform-${id}`, `platforms/${id}`)
  for (const k of new Set([LAYOUT[stage].cover, ...LAYOUT[stage].zones.flat().map(z => z.kind)]))
    for (const file of [k, `${k}_damaged`, `${k}_broken`]) if (hasPicture(`art/hideouts/${file}`)) art(file, `hideouts/${file}`)
  const looks = new Set(STAGES[stage].zones.flatMap(z => Object.keys(z)).flatMap(e => [lookFor(e as EnemyId, id), e.replace('_', '-')]))
  looks.add(bossLook(id)).add('parrot')
  for (const style of helpersIn(stage)) looks.add(style)
  if (hasPicture(`art/attacks/${id}`)) art(`attack-${id}`, `attacks/${id}`)
  for (const look of looks) for (const p of picturesOf(look)) pictures.set(p, charUrl(p))
  return { pictures, voices: [...TALK[id].before, ...TALK[id].after].flatMap(l => l.voice ?? []) }
}

export class Play extends Phaser.Scene {
  protected d!: PlayData
  hero = this.freshHero(0)
  private maxHealth = 0
  private carried: GunId[] = []
  private gunId: GunId = 'blaster'
  private stats!: ReturnType<typeof gunStats>
  private ammo: Partial<Record<GunId, number>> = {}
  private reload = 0
  private cooldown = 0
  private power = 0
  private combo = 0
  private comboT = 0
  protected run!: RunResult
  private zone = 0
  phase: 'fight' | 'go' | 'talk' | 'won' | 'down' = 'fight'
  protected phaseT = 0
  W = 1280
  camX = 0
  private time_ = 0
  enemies: Enemy[] = []
  private hideouts: Hideout[] = []
  private covers: Block[] = []
  private drums: Block[] = []
  protected ledges: Ledge[] = []
  private bullets: Bullet[] = []
  private hazards: Hazard[] = []
  private boss: Boss | null = null
  private script: Line[] = []
  private part: 'before' | 'after' = 'before'
  private lineT = 0
  private lineAge = 0
  private road: Phaser.GameObjects.TileSprite | null = null
  private car: Phaser.GameObjects.Image | null = null
  private wheels: Phaser.GameObjects.Image[] = []
  private look = 'hero'
  private pickups: Pickup[] = []
  private heroImg!: Phaser.GameObjects.Image
  private heroArms!: Phaser.GameObjects.Image
  private siren!: Phaser.GameObjects.Rectangle
  private sirenT = 0
  protected charge = 0
  helpers: Helper[] = []
  /** Seconds until a helper may shout about a hit again. */
  quiet = 0
  protected bombs = 0
  /** Seconds the ice still slows the hero. */
  private chill = 0
  private lines!: Phaser.GameObjects.Graphics
  maxExposed = 1

  constructor(key = 'play') { super(key) }

  get stageId() { return STAGES[this.d.stage].id }
  get talking() { return this.phase === 'talk' }
  private get ride() { return !!LAYOUT[this.d.stage].ride }
  /** How far the enemies' ground is above the hero's. */
  get lift() { return this.ride ? LIFT : 0 }
  /** How far the car seat lifts the hero. */
  private get seat() { return this.ride ? (this.hero.duck ? 8 : 34) : 0 }
  /** Keeps a spot well inside the view. */
  inside(x: number) { return Phaser.Math.Clamp(x, this.camX + 60, this.camX + this.W - 60) }

  private freshHero(health: number) {
    return {
      x: 270, y: FLOOR, vy: 0, face: 1, angle: 0, duck: false, health, safe: 0, hurt: 0, aiming: 0,
      grounded: true, jumped: false, climb: null as { from: number; to: number; t: number } | null,
    }
  }

  protected get tune() { return LAYOUT[this.d.stage].music }

  preload() {
    this.load.on('progress', this.d.hooks.loading)
    const want = new Map<string, string>()
    this.pictures(want)
    const look = heroLook(this.stageId), clothes = picturesOf(look), pack = closedPack(look)
    // Pictures of the last stage are freed, or a phone runs out of memory after a few stages.
    for (const key of stageArt) if (!want.has(key) && !clothes.includes(key)) { this.textures.remove(key); stageArt.delete(key) }
    const add = (key: string, url: string) => { if (!this.textures.exists(key)) { this.load.image(key, url); stageArt.add(key) } }
    want.forEach((url, key) => add(key, url))
    const dress = () => { for (const p of clothes) add(p, charUrl(p)) }
    if (!pack) return dress()
    this.load.once(`filecomplete-binary-${look}`, (_key: string, _type: string, bytes: ArrayBuffer) => { this.cache.binary.remove(look); openPack(look, bytes); dress() })
    this.load.binary(look, pack)
  }

  /** Lists the pictures this stage needs, each with its address. */
  protected pictures(want: Map<string, string>) {
    const { pictures, voices } = stageFiles(this.d.stage)
    for (const [key, url] of pictures) want.set(key, url)
    for (const v of voices) if (!this.cache.audio.exists(v)) this.load.audio(v, audioUrl(`voices/${v}`))
  }

  init(d: PlayData) { this.d = d }

  create() {
    const { profile, view } = this.d
    this.W = view.w
    this.maxHealth = maxHealth(profile)
    this.carried = [...profile.guns]
    this.ammo = {}
    this.hold(profile.gun)
    this.hero = this.freshHero(this.maxHealth)
    this.run = { score: 0, health: 0, shots: 0, hits: 0, continues: 0, bestCombo: 1 }
    this.phaseT = this.reload = this.cooldown = this.power = this.combo = this.comboT = this.camX = this.time_ = this.sirenT = this.charge = this.quiet = this.chill = 0
    this.helpers = []
    this.bombs = balance.bomb.at_start
    this.boss = this.road = this.car = null
    this.look = heroLook(this.stageId)
    this.hazards = []; this.wheels = []
    this.d.hooks.say(null)
    this.enemies = []; this.hideouts = []; this.covers = []; this.drums = []; this.ledges = []; this.bullets = []; this.pickups = []
    this.cameras.main.setOrigin(0, 0).setZoom(view.k)
    this.scenery()
    this.heroImg = this.add.image(0, 0, 'hero/idle').setOrigin(PIVOT.x, PIVOT.y).setScale(SCALE).setDepth(6)
    this.heroArms = this.add.image(0, 0, 'hero/idle').setVisible(false).setDepth(6.1)
    this.siren = this.add.rectangle(0, 0, this.W, VIEW_H, 0xff2a1f).setOrigin(0).setScrollFactor(0).setDepth(9).setAlpha(0)
    this.lines = this.add.graphics().setDepth(12)
    this.events.once('shutdown', () => { lowHealth(false); engine(false); jetpack(false); voice(null) })
    this.events.on('pause', () => { engine(false); jetpack(false) })
    this.events.once('shutdown', () => this.events.off('pause'))
    music(this.tune)
    this.startZone(0)
    this.d.hooks.ready()
    this.step(0)
  }

  protected scenery() {
    const { stage } = this.d
    const id = STAGES[stage].id
    const bg = `bg-${id}`
    const world = this.W * 3
    const src = this.textures.get(bg).getSourceImage()
    const w = (VIEW_H * src.width) / src.height
    if (this.ride) {
      this.road = this.add.tileSprite(0, 0, this.W, VIEW_H, bg).setOrigin(0).setScrollFactor(0).setDepth(-10)
      this.road.setTileScale(VIEW_H / src.height)
      this.train()
    } else for (let i = 0; i * w < world; i++)
      this.add.image(i * w, 0, bg).setOrigin(0).setDisplaySize(w + 1, VIEW_H).setFlipX(i % 2 === 1).setDepth(-10)

    LAYOUT[stage].zones.forEach((spots, z) => {
      const left = z * this.W
      const name = LAYOUT[stage].cover
      const cover = KINDS[name] as Kind
      const { hits, cover_hits, kinds } = balance.breakables
      const c = this.ride ? null : this.block(name, left + 390, FLOOR + 6, cover.w * 0.8, cover.h * 0.8, cover_hits, 5)
      if (c) this.covers.push(c)
      if (c && cover.top) this.ledges.push({ x: c.x, w: c.w, y: FLOOR - cover.top * 0.8, on: c })
      for (const spot of spots) {
        const kind: Kind = KINDS[spot.kind]
        const x = this.place(z, spot.x)
        const base = FLOOR - this.lift - (spot.up ?? 0)
        if (spot.up === PLATFORM) {
          const w = Math.max(230, kind.w + 40)
          this.add.image(x, base - 4, `platform-${id}`).setOrigin(0.5, 0).setDisplaySize(w, PLATFORM + 8).setDepth(0)
          this.ledges.push({ x, w, y: base })
        }
        const h: Hideout = { ...this.block(spot.kind, x, base + 4, kind.w, kind.h, kinds.includes(spot.kind) ? hits : Infinity, 2), base, spot, kind, enemy: null }
        this.hideouts.push(h)
        if (kind.top) this.ledges.push({ x, w: kind.w, y: base - kind.top, on: h })
      }
      const loot = drumContents(z, Math.random())
      drumSpots(spots).forEach((d, i) => {
        const x = this.place(z, d.x)
        const drum = this.block('drum', x, FLOOR - this.lift - d.up + 4, 70, 88, balance.drums.hits, 4)
        drum.loot = loot[i]
        // A slow glow, so a drum is never mistaken for scenery.
        drum.glow = this.glow(x, drum.base - 40, 0xffd23f, 150).setDepth(3.5).setAlpha(0.35)
        this.tweens.add({ targets: drum.glow, alpha: 0.75, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' })
        this.drums.push(drum)
      })
    })
  }

  /** One flat wagon under each zone's hideouts, and the car the hero drives beside them. */
  private train() {
    const deck = FLOOR - LIFT
    const g = this.add.graphics().setDepth(1)
    g.fillStyle(0x14182b).fillRect(this.W * 0.3, deck + 22, this.W * 2.7, 12)
    for (let z = 0; z < 3; z++) {
      const left = this.place(z, 460), w = 790
      g.fillStyle(0x14182b).fillRoundedRect(left - 5, deck - 3, w + 10, 44, 8)
      g.fillStyle(0x7a4a32).fillRoundedRect(left, deck + 2, w, 34, 5).fillStyle(0xa3684a).fillRect(left + 4, deck + 4, w - 8, 9)
      for (const x of [70, 150, w - 150, w - 70]) this.wheels.push(this.add.image(left + x, deck + 50, 'wheel').setDepth(1.1))
    }
    this.car = this.add.image(0, 0, 'vintage_car').setOrigin(0.44, 1).setDepth(6.05)
    this.car.setScale(230 / this.car.width)
  }

  private place(zone: number, x: number) { return zone * this.W + (this.W - 1280) * 0.5 + x }

  private block(name: Block['name'], x: number, base: number, w: number, h: number, hp: number, depth: number): Block {
    const img = this.add.image(x, base, name).setOrigin(0.5, 1).setDisplaySize(w, h).setDepth(depth)
    return { name, x, base, w, h, img, hp, full: hp, broken: false }
  }

  protected startZone(z: number) {
    this.zone = z
    this.phase = 'fight'
    this.maxExposed = STAGES[this.d.stage].max_exposed
    this.enemies = zoneRoster(this.d.stage, z).map(e => {
      if (e.power === 'fly') return new Flyer(this, e.id)
      const enemy = new Enemy(this, e.id, e.alone)
      enemy.vanishes = e.power === 'vanish'
      return enemy
    })
    this.hero.health = this.maxHealth
    this.d.hooks.message(z ? `Zone ${z + 1} of 3 · Health 100%` : 'Zone 1 of 3')
  }

  /** Continue after going down: same zone, same enemies with the damage they already took. */
  revive() {
    this.run.continues++
    this.d.profile.chances--
    this.hero.health = this.maxHealth
    this.bombs = Math.max(this.bombs, balance.bomb.at_start)
    this.chill = 0
    this.hero.safe = 1.5
    this.ammo = {}
    this.hold(this.gunId)
    for (const b of this.bullets) b.img.destroy()
    this.bullets = []
    this.clearHazards()
    for (const e of this.enemies) if (e.home && e.state !== 'dead') e.hide()
    this.boss?.begin()
    this.phase = 'fight'
    music(LAYOUT[this.d.stage].music)
  }

  exposed() { return this.enemies.filter(e => !(e instanceof Flyer) && ['warn', 'exposed', 'gone'].includes(e.state)).length }
  heroCentre() { return { x: this.hero.x, y: this.hero.y - this.seat - (this.hero.duck ? 38 : 72) } }
  heroBox() {
    const h = this.hero, tall = (h.duck ? 66 : 118) + this.seat
    return box(h.x - 20, h.y - tall, 40, tall)
  }
  /** What shields a ducking hero: the piece in front of him, or the car he sits in. */
  private cover(): Block | 'car' | undefined {
    if (this.ride) return this.hero.duck ? 'car' : undefined
    return this.hero.duck && this.hero.y >= FLOOR ? this.covers.find(c => !c.broken && Math.abs(c.x - this.hero.x) < c.w / 2 + 38) : undefined
  }

  update(_: number, ms: number) { this.step(Math.min(ms, 34) / 1000) }

  /** Moves the whole game forward by dt seconds. Tests call this directly to play faster than real time. */
  step(dt: number) {
    this.time_ += dt
    this.sirenT -= dt
    this.moveHero(dt)
    if (this.phase === 'fight' || this.phase === 'go') this.gun(dt)
    if (this.phase === 'fight') this.fight(dt)
    else if (this.phase === 'talk') this.listen(dt)
    this.useBomb()
    this.moveBullets(dt)
    this.moveHazards(dt)
    this.takePickups()
    this.callHelpers(dt)
    this.moveCamera(dt)
    this.draw()
    // Last, because the hooks may shut this scene down.
    if (this.phaseT > 0 && (this.phaseT -= dt) <= 0) {
      this.run.health = this.hero.health
      this.d.hooks[this.phase === 'won' ? 'clear' : 'down']({ ...this.run })
    }
  }

  protected fight(dt: number) {
    if (this.combo && (this.comboT -= dt) <= 0) this.combo = 0
    const waiting = this.enemies.filter(e => e.state === 'waiting')
    const living = this.enemies.filter(e => e.state !== 'dead')
    const soloist = living.find(e => e.alone)
    for (const e of waiting) {
      if (soloist && e !== soloist) continue
      if (e instanceof Flyer) {
        // One in the air at a time.
        if (!living.some(o => o instanceof Flyer && o.here)) e.launch()
        continue
      }
      const spot = this.freeHideout(e)
      if (spot) e.enter(spot)
    }
    for (const e of living) if (e.here) { e.hurt -= dt; e.step(dt) }
    if (living.length) return

    if (this.boss) return (this.boss.t -= dt) > 0 ? undefined : this.talk('after')
    this.d.hooks.zoneCleared()
    if (this.zone === 2) return this.sendBoss()
    this.phase = 'go'
    this.d.hooks.go(true)
  }

  private sendBoss() {
    this.enemies.push((this.boss = new Boss(this)))
    if (balance.boss.health_pack_before_fight) this.drop('health', this.inside(this.hero.x + 130), FLOOR)
    this.d.hooks.message(`Boss: ${TALK[this.stageId].boss}`)
    if (this.d.profile.lights) this.sirenT = 3
    sfx('enemy_unlock')
  }

  /** The first call sends the big parrot. While it is in the air, it calls two small ones instead. */
  sendParrots() {
    const out = this.enemies.filter((e): e is Parrot => e instanceof Parrot && e.state !== 'dead')
    const from = { x: this.boss!.x, y: this.boss!.feet - 170 }
    const big = out.find(p => !p.small)
    if (!big) this.enemies.push(new Parrot(this, false, from))
    else if (out.length === 1) for (let i = 0; i < balance.parrot.helpers; i++) this.enemies.push(new Parrot(this, true, { x: this.camX + this.W + 60, y: 160 + i * 90 }))
    sfx('parrot_squawk')
  }

  /** The hero and the boss trade their lines, one bubble at a time. */
  talk(part: 'before' | 'after') {
    this.phase = 'talk'
    this.part = part
    this.script = [...TALK[this.stageId][part]]
    this.clearHazards()
    for (const h of this.helpers) h.hush()
    for (const b of this.bullets) b.img.destroy()
    this.bullets = []
    this.hero.face = this.boss!.x < this.hero.x ? -1 : 1
    duckMusic(true)
    this.nextLine()
  }

  private nextLine() {
    const line = this.script.shift()
    const boss = this.boss!
    this.lineAge = 0
    input.next = false
    voice(null)
    boss.speaking = line?.who === 'boss'
    if (line) {
      const at = line.who === 'boss' ? { x: boss.x, y: boss.feet - 170 } : { x: this.hero.x, y: this.hero.y - this.seat - 140 }
      this.d.hooks.say({ ...line, name: line.who === 'boss' ? TALK[this.stageId].boss : 'You', x: at.x - this.camX, y: at.y })
      const spoken = line.voice ? voice(line.voice) : 0
      this.lineT = Math.max(spoken + 0.3, 1.1 + line.text.length * 0.055)
      return
    }
    this.d.hooks.say(null)
    duckMusic(false)
    if (this.part === 'before') {
      this.phase = 'fight'
      boss.begin()
    } else {
      this.phase = 'won'
      this.phaseT = 2.6
    }
  }

  private listen(dt: number) {
    this.lineAge += dt
    this.boss!.draw()
    // A tap in the first moment was meant for the fight, not for the bubble.
    if (this.lineAge > this.lineT || (input.next && this.lineAge > 0.3)) this.nextLine()
    input.next = false
  }

  freeHideout(e: Enemy) {
    const here = this.hideouts.slice(...this.zoneSlice())
    const fits = here.filter(h => (h.kind.mode === 'door') === (e.id === 'heavy') && (e.id !== 'sniper' || isHigh(h.spot)))
    return Phaser.Utils.Array.GetRandom(fits.filter(h => !h.enemy && !h.broken)) as Hideout | null
  }
  private zoneSlice(): [number, number] {
    const sizes = LAYOUT[this.d.stage].zones.map(z => z.length)
    const from = sizes.slice(0, this.zone).reduce((a, b) => a + b, 0)
    return [from, from + sizes[this.zone]]
  }

  private moveHero(dt: number) {
    const h = this.hero
    this.chill -= dt
    h.safe -= dt; h.hurt -= dt; h.aiming -= dt
    const active = this.phase === 'fight' || this.phase === 'go'
    if (h.climb) {
      h.climb.t = Math.min(1, h.climb.t + dt / HERO.climb)
      h.y = h.climb.from + (h.climb.to - h.climb.from) * h.climb.t
      if (h.climb.t === 1) { h.climb = null; h.grounded = true; h.jumped = false }
      input.jump = false
      return
    }
    h.duck = active && h.grounded && input.duck
    const move = active && !h.duck ? input.move : 0
    h.x += move * HERO.run * (this.chill > 0 ? balance.shots.ice_slow : 1) * dt
    const right = this.phase === 'go' ? (this.zone + 2) * this.W : this.camX + this.W
    h.x = Phaser.Math.Clamp(h.x, this.camX + 40, right - 40)
    if (Math.abs(move) > 0.1 && h.aiming <= 0) h.face = Math.sign(move)
    const from = h.y
    if (active && input.jump && h.grounded) {
      if (!h.duck) { h.vy = -HERO.jump * (this.ride ? 0.6 : 1); h.jumped = true; sfx('hero_jump') }
      else if (h.y < FLOOR) h.y += 1 // down and jump: drop through to the ground
    }
    input.jump = false
    const under = this.ledges.filter(l => !l.on?.broken && Math.abs(l.x - h.x) < l.w / 2 + 8)
    const start = h.y
    h.vy += HERO.gravity * dt
    h.y += h.vy * dt
    const ground = Math.min(FLOOR, ...under.filter(l => start <= l.y && h.y >= l.y).map(l => l.y))
    h.grounded = h.y >= ground
    if (h.grounded) { h.y = ground; h.vy = 0; h.jumped = false; return }
    // At the top of a jump, hands that reach a ledge pull the hero up onto it.
    if (!active || !h.jumped || h.vy < -250 || from < h.y - 200) return
    const grab = under.filter(l => l.y < h.y && h.y - l.y <= HERO.reach).sort((a, b) => b.y - a.y)[0]
    if (grab) { h.climb = { from: h.y, to: grab.y, t: 0 }; h.vy = 0 }
  }

  /** Takes a gun in hand. Each gun keeps the rounds left in it. */
  private hold(id: GunId) {
    this.gunId = id
    this.stats = gunStats(this.d.profile, id)
    this.ammo[id] ??= this.stats.magazine
    this.reload = 0
    this.cooldown = Math.max(this.cooldown, 0.15)
    if (!this.ammo[id]) this.startReload()
  }

  private heroBody() {
    const h = this.hero
    if (h.duck) return 'body-crouch-aim'
    if (this.ride) return 'body-idle'
    if (!h.grounded) return h.vy < 250 ? 'body-jump' : 'body-fall'
    return Math.abs(input.move) > 0.1 ? `body-run-${this.runFrame()}` : 'body-idle'
  }
  private runFrame() { return (Math.floor(this.time_ * 12) % 6) + 1 }

  private heroShoulder() {
    const h = this.hero
    const at = bodyShoulder(this.look, this.heroBody())
    return { x: h.x + h.face * at.x * SCALE, y: h.y - this.seat + at.y * SCALE }
  }

  /** Where the gun really points: at the cursor or along the stick, bent by the aim help. The picture and the shot both use it. */
  private heroAim() {
    const h = this.hero
    const shoulder = this.heroShoulder()
    const arms = armsFor(this.look, this.gunId)
    const cursor = input.pointer && { x: input.pointer.x + this.camX, y: input.pointer.y }
    // Too close to the body there is no sensible line through the cursor, so only its direction counts.
    const near = cursor && Math.hypot(cursor.x - shoulder.x, cursor.y - shoulder.y) < arms.reach * SCALE
    let aim = aimArms(shoulder, arms, SCALE, cursor && !near ? cursor : h.angle, h.face)
    let target: Enemy | null = null
    let goal: Block | null = null
    // Aim help: bend toward the exposed enemy nearest to the line of fire, never toward a hidden one. Then drums.
    let best = Phaser.Math.DegToRad(balance.aim_assist_degrees)
    const wanted = aim.angle
    const bend = (x: number, y: number) => {
      if ((x - shoulder.x) * h.face < 0) return false
      const to = aimArms(shoulder, arms, SCALE, { x, y }, h.face)
      const off = Math.abs(Phaser.Math.Angle.Wrap(to.angle - wanted))
      if (off >= best) return false
      best = off
      aim = to
      return true
    }
    for (const e of this.enemies) if (e.up && !e.shy && bend(e.hurtbox().centerX, e.hurtbox().centerY)) target = e
    if (!target) for (const d of this.drums) if (!d.broken && this.seen(d.x) && bend(d.x, d.base - d.h / 2)) goal = d
    return { ...aim, target, goal, shoulder, arms }
  }

  seen(x: number) { return x > this.camX && x < this.camX + this.W }

  protected gun(dt: number) {
    const h = this.hero
    this.cooldown -= dt
    if (input.swap && this.carried.length > 1) {
      this.hold(this.carried[(this.carried.indexOf(this.gunId) + 1) % this.carried.length])
      sfx('hero_reload', 1.5)
    }
    input.swap = false
    if (this.reload > 0 && (this.reload -= dt) <= 0) this.ammo[this.gunId] = this.stats.magazine
    if (input.reload && this.reload <= 0 && this.ammo[this.gunId]! < this.stats.magazine) this.startReload()
    input.reload = false

    if (input.pointer) h.angle = Math.atan2(input.pointer.y - (h.y - 80), input.pointer.x + this.camX - h.x)
    else if (input.angle !== null) h.angle = input.angle
    else if (!input.fire) h.angle = h.face > 0 ? 0 : Math.PI
    if (!input.fire) return
    h.face = Math.cos(h.angle) < 0 ? -1 : 1
    h.aiming = 0.25
    if (this.cooldown > 0 || h.climb || this.cover()) return
    if (this.reload > 0) {
      sfx('hero_empty')
      this.cooldown = 0.4
      return
    }
    this.shoot()
    if (--this.ammo[this.gunId]! <= 0) this.startReload()
  }

  private startReload() {
    this.reload = this.stats.reload
    sfx('hero_reload')
  }

  private shoot() {
    const { angle, muzzle, target, goal } = this.heroAim()
    const g = this.stats
    this.cooldown = 1 / g.shots_per_s
    this.run.shots++
    const shot: Shot = { target, goal, hit: false, free: false, left: g.pellets }
    const damage = g.damage + (this.power > 0 ? balance.pickups.power_round_extra_damage : 0)
    for (let i = 0; i < g.pellets; i++)
      this.fire(muzzle, angle + Phaser.Math.DegToRad(g.spread_degrees) * (i - (g.pellets - 1) / 2), HERO.bullet, damage, shot, g.splash)
    this.muzzleFlash(muzzle, true)
    if (this.power > 0) this.power--
    sfx('hero_shoot', GUN_PITCH[this.gunId])
  }

  enemyFire(e: Enemy) {
    const { throws } = LAYOUT[this.d.stage]
    if (throws && (e.id === 'scout' || e.id === 'boss')) return this.fling(e.aim.muzzle, e.aim.angle, BULLET_SPEED[e.id], e.rules.damage, throws)
    this.fire(e.aim.muzzle, e.aim.angle, BULLET_SPEED[e.id], e.rules.damage, null, 0, shotStyle(this.stageId, e.id))
    this.muzzleFlash(e.aim.muzzle, false)
    if (e.id === 'heavy') { if (e.shots === 1) sfx('heavy_shoot'); else sfx('gunner_shoot', 0.8) }
    else sfx(e.id === 'gunner' ? 'gunner_shoot' : e.id === 'sniper' ? 'sniper_shoot' : e.id === 'scout' ? 'scout_shoot' : 'gunner_shoot', e.id === 'shield_trooper' ? 0.85 : 1)
  }

  /** A thrown thing that flies like a bullet. Without a picture named, it is the boss's own. */
  fling(from: Point, angle: number, speed: number, damage: number, key = this.attackKey()) {
    this.fire(from, angle, speed, damage, null)
    const { img } = this.bullets.at(-1)!
    img.setTexture(key)
    img.setScale(46 / Math.max(img.width, img.height))
    if (key === 'knife') sfx('knife_throw')
    else sfx('hero_jump', 1.5)
  }
  private attackKey() {
    const own = `attack-${this.stageId}`
    return this.textures.exists(own) ? own : LAYOUT[this.d.stage].throws ?? 'attack'
  }

  toss(t: Toss) {
    const img = this.add.image(t.x, t.y, this.attackKey()).setDepth(7).setVisible(!t.wait)
    img.setScale((t.r * 2.3) / Math.max(img.width, img.height))
    const mark = t.mark === undefined ? null : this.add.image(t.mark, FLOOR + 4, 'mark').setDepth(4.2)
    this.hazards.push({ vx: 0, vy: 0, g: 0, blast: 0, wait: 0, ...t, img, mark })
    sfx('heavy_step', 1.3)
  }

  private clearHazards() {
    for (const h of this.hazards) { h.img.destroy(); h.mark?.destroy() }
    this.hazards = []
  }

  private moveHazards(dt: number) {
    this.hazards = this.hazards.filter(h => {
      h.mark?.setScale(1 + 0.12 * Math.sin(this.time_ * 9))
      if ((h.wait -= dt) > 0) return true
      h.vy += h.g * dt
      h.x += h.vx * dt
      h.y += h.vy * dt
      h.img.setVisible(true).setPosition(h.x, h.y).setRotation(h.img.rotation + (h.vx ? Math.sign(h.vx) * 7 : 3) * dt)
      const struck = Phaser.Geom.Intersects.CircleToRectangle(new Phaser.Geom.Circle(h.x, h.y, h.r * 0.85), this.heroBox())
      const landed = h.vy > 0 && h.y >= FLOOR - h.r * 0.8
      if (struck || (landed && Math.abs(h.x - this.hero.x) < h.blast && this.hero.y > FLOOR - 60)) this.strike(h.damage)
      const gone = struck || landed || h.x < this.camX - 80 || h.x > this.camX + this.W + 80
      if (!gone) return true
      if (struck || landed) {
        this.burst(h.x, h.y, 'smoke', 0.4)
        this.cameras.main.shake(90, 0.003)
        sfx('hideout_hit')
      }
      h.img.destroy()
      h.mark?.destroy()
      return false
    })
  }

  /** Hurts the hero, unless he was hit a moment ago. */
  strike(damage: number) {
    if (this.phase === 'fight' && this.hero.safe <= 0) this.hitHero(damage)
  }

  private muzzleFlash(at: Point, hero: boolean) {
    this.burst(at.x, at.y, hero ? 'flash-hero' : 'flash-enemy', 0.09)
    this.light(at.x, at.y, hero ? 0xffc21a : 0xff5030, 150, 0.12, 0.35)
  }

  private fire(from: Point, angle: number, speed: number, damage: number, shot: Shot | null, splash = 0, style?: ShotStyle) {
    const hero = !!shot
    const img = this.add.image(from.x, from.y, hero ? (this.power > 0 ? 'bolt-power' : 'bolt-hero') : style ? `shot_${style}` : 'bolt-enemy').setRotation(angle).setDepth(10)
    if (style) img.setScale(46 / img.width)
    if (splash) img.setScale(1.5)
    this.bullets.push({ img, x: from.x, y: from.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, hero, damage, splash, shot, style })
    // An enemy standing right against the hero is between him and the muzzle.
    if (hero) { const b = this.bullets.at(-1)!; b.x -= Math.cos(angle) * 60; b.y -= Math.sin(angle) * 60 }
  }

  private moveBullets(dt: number) {
    const heroBox = this.heroBox()
    const covered = this.cover()
    this.bullets = this.bullets.filter(b => {
      const path = new Phaser.Geom.Line(b.x, b.y, (b.x += b.vx * dt), (b.y += b.vy * dt))
      const meets = (r: Box) => Phaser.Geom.Intersects.LineToRectangle(path, r)
      b.img.setPosition(b.x, b.y)
      let gone = b.x < this.camX - 60 || b.x > this.camX + this.W + 60 || b.y < -60
      if (!gone && b.y > FLOOR + 20) { gone = true; this.burst(b.x, FLOOR + 20, 'puff', 0.2) }
      if (!gone && b.shot) {
        const { shot } = b
        const e = this.enemies.find(e => e.up && meets(e.hurtbox()))
        if (e) {
          gone = true
          if (!shot.hit) this.run.hits++
          shot.hit = true
          this.hitEnemy(e, b.damage)
        } else {
          // Aimed shots pass over other hideouts. The rest stop at whatever stands in the way.
          const solid = shot.target ? [] : shot.goal ? [shot.goal] : [...this.drums, ...this.hideouts]
          const h = solid.find(h => !h.broken && meets(box(h.x - h.w * 0.38, h.base - h.h * 0.85, h.w * 0.76, h.h * 0.85)))
          if (h) {
            gone = true
            shot.free ||= h.hp < Infinity
            this.burst(b.x, b.y, 'puff', 0.25)
            sfx('hideout_hit')
            this.damage(h, b.damage)
          }
        }
        if (gone && b.splash) this.explode(b.x, b.y, b.splash, b.damage, e)
      } else if (!gone && covered) {
        if (meets(box(this.hero.x - 90, FLOOR - 125, 180, 125))) { gone = true; this.burst(b.x, b.y, 'puff', 0.25); sfx('hideout_hit'); if (covered !== 'car') this.damage(covered, 1) }
      } else if (!gone && this.phase === 'fight' && this.hero.safe <= 0 && meets(heroBox)) { gone = true; this.hitHero(b.damage, b.style) }
      if (gone) b.img.destroy()
      // A shot at a drum, at a breakable hideout, or at a target that fell while it was in the air is not a miss.
      if (gone && b.shot && --b.shot.left === 0 && !b.shot.hit && (b.shot.free || b.shot.target?.state === 'dead')) this.run.shots--
      return !gone
    })
  }

  /** Hurts every exposed enemy and breakable piece in a circle, except one that was already hit directly. True if it hurt an enemy. */
  explode(x: number, y: number, radius: number, damage: number, direct?: Enemy) {
    this.burst(x, y, 'smoke', 0.5)
    this.light(x, y, 0xff9a30, radius * 3, 0.45, 0.8)
    this.cameras.main.shake(140, 0.004)
    sfx('heavy_shoot', 0.7)
    const near = (px: number, py: number) => Math.hypot(px - x, py - y) < radius
    const hurt = this.enemies.filter(e => e !== direct && e.up && near(e.hurtbox().centerX, e.hurtbox().centerY))
    for (const e of hurt) if (e.up) this.hitEnemy(e, damage)
    for (const b of [...this.drums, ...this.hideouts]) if (!b.broken && near(b.x, b.base - b.h / 2)) this.damage(b, damage)
    return hurt.length > 0
  }

  /** The last hideouts of a zone never break, so every enemy always has somewhere to come from. */
  private mustStay(b: Block) {
    const here = this.hideouts.slice(...this.zoneSlice()).filter(h => h.kind.mode !== 'door' && !h.broken)
    const me = here.find(h => h.img === b.img)
    if (!me) return !this.drums.includes(b) && !this.covers.includes(b)
    const rest = here.filter(h => h !== me)
    return rest.length < 2 || (isHigh(me.spot) && !rest.some(h => isHigh(h.spot)))
  }

  private damage(b: Block, amount: number) {
    if (b.broken || b.hp === Infinity || !this.seen(b.x)) return
    b.hp -= amount
    if (b.hp <= 0 && this.mustStay(b)) b.hp = 1
    const pic = b.name === 'drum' ? 'drum_hit' : `${b.name}_damaged`
    if (b.hp <= b.full / 2 && this.textures.exists(pic)) b.img.setTexture(pic).setDisplaySize(b.w, b.h)
    this.tweens.add({ targets: b.img, x: b.x + 4, duration: 40, yoyo: true, repeat: 1, onComplete: () => (b.img.x = b.x) })
    if (b.hp <= 0) this.break(b)
  }

  private break(b: Block) {
    b.broken = true
    const pic = b.name === 'drum' ? 'drum_open' : `${b.name}_broken`
    if (this.textures.exists(pic)) b.img.setTexture(pic).setDisplaySize(b.w, b.h)
    else b.img.setDisplaySize(b.w, b.h * 0.28).setTint(0x8a8078)
    this.debris(b)
    sfx('shield_break', 0.8)
    b.glow?.destroy()
    if (b.loot) return this.drop(b.loot, b.x, b.base - 4)
    if (this.covers.includes(b)) return
    this.run.score += balance.breakables.points
    this.pop(b.x, b.base - b.h - 14, `+${balance.breakables.points}`, '#fff2c4', 30)
    const e = this.hideouts.find(h => h.img === b.img)?.enemy
    if (e) {
      // One that has vanished isn't there yet.
      if (e.state !== 'gone') this.hitEnemy(e, 1)
      if (e.hp > 0) e.flee()
    }
    const { radius, damage } = balance.breakables.barrel_blast
    if (b.name === 'barrels' || b.name === 'rum_barrels') this.explode(b.x, b.base - b.h / 2, radius, damage)
  }

  private debris(b: Block) {
    const colour = { crates: 0xc98a3c, barrels: 0x3f7fc4, sandbags: 0xd4b988, desks: 0x5f7f88, ruins: 0xe0b56c, bushes: 0x5d9a3a, drum: 0xf0b020 }[b.name as string] ?? 0xb0a898
    for (let i = 0; i < 9; i++) {
      const chip = this.add.rectangle(b.x + between(-b.w / 3, b.w / 3), b.base - between(10, b.h), between(8, 18), between(6, 12), colour).setStrokeStyle(3, 0x14182b).setDepth(8)
      this.tweens.add({ targets: chip, x: chip.x + between(-90, 90), angle: between(-300, 300), duration: 600 })
      this.tweens.add({ targets: chip, y: { value: b.base, ease: 'Back.In' }, alpha: { value: 0, delay: 350, duration: 250 }, duration: 600, onComplete: () => chip.destroy() })
    }
  }

  hitEnemy(e: Enemy, damage: number) {
    const shield = rulesShieldLeft(e.rules)
    const hadShield = e.hp > shield
    e.hp -= damage
    e.hurt = 0.14
    this.comboT = balance.combo.window_s
    const b = e.hurtbox()
    this.burst(b.centerX, b.centerY, 'spark', 0.18)
    if (e.hp > 0) {
      if (e.id === 'shield_trooper' && hadShield) sfx(e.hp > shield ? 'shield_block' : 'shield_break')
      else sfx('enemy_hit')
      return
    }
    e.state = 'dead'
    if (e.home) { e.home.enemy = null; e.home.img.x = e.home.x }
    this.combo++
    if (!this.helpers.length) this.charge = Math.min(balance.companion.charge_defeats, this.charge + 1)
    const times = multiplier(this.combo)
    if (times > multiplier(this.combo - 1)) { sfx('combo', 1 + 0.12 * (times - 2)); this.pop(this.hero.x, this.hero.y - 170, `Combo x${times}`, '#ffd23f', 40) }
    this.run.bestCombo = Math.max(this.run.bestCombo, times)
    this.run.score += e.rules.points * times
    this.d.profile.coins += e.rules.coins
    sfx('enemy_defeat')
    sfx('coin')
    this.pop(b.centerX, b.top - 10, `+${e.rules.points * times}`, '#fff2c4', 36)
    this.burst(b.centerX, b.centerY, 'smoke', 0.5)
    if (e instanceof Boss) {
      // The boss stays down in view for the last words, and the parrots leave.
      e.act = 'dead'
      e.t = 0.9
      e.draw()
      this.clearHazards()
      this.cameras.main.shake(300, 0.006)
      for (const p of this.enemies) if (p !== e && p.state !== 'dead') { p.state = 'dead'; this.tweens.add({ targets: p.img, y: -80, duration: 700, onComplete: () => p.img.destroy() }) }
      return
    }
    e.strip()
    e.img.setTexture(e.fallen).setAlpha(1)
    if (!e.door) e.crop()
    this.tweens.add({ targets: e.img, y: '-=26', alpha: 0, duration: 420, onComplete: () => e.img.destroy() })
  }

  private hitHero(damage: number, style?: ShotStyle) {
    const h = this.hero
    if (style === 'ice') this.chill = balance.shots.ice_s
    if (style === 'ink') this.blot()
    h.health = Math.max(0, h.health - damage)
    h.safe = balance.hero.hit_immunity_s
    h.hurt = 0.2
    if (balance.combo.breaks_on_hit) this.combo = 0
    this.d.hooks.hurt()
    this.cameras.main.shake(120, 0.004)
    if (h.health > 0) return sfx('hero_hit')
    this.phase = 'down'
    this.phaseT = 1.3
    lowHealth(false)
    sfx('hero_down')
  }

  private drop(loot: Loot, x: number, base: number) {
    if (this.ride) base = FLOOR // it falls off the train, within reach of the car
    const found = GUNS.map(g => g.id as GunId).filter(id => !this.carried.includes(id))
    const kind = loot !== 'gun' ? loot : (Phaser.Utils.Array.GetRandom(found) as GunId | undefined) ?? 'power'
    const img = this.add.image(x, base - 34, kind === 'health' ? 'health_pack' : kind === 'power' ? 'power_rounds' : kind === 'bomb' ? 'power_bomb' : `gun-${kind}`).setDepth(5.5)
    img.setScale((kind === 'health' || kind === 'power' || kind === 'bomb' ? 62 : 92) / Math.max(img.width, img.height))
    this.pickups.push({ img, kind, x, base })
  }

  private takePickups() {
    if (this.phase === 'down') return
    this.pickups = this.pickups.filter(p => {
      p.img.y = p.base - 36 + Math.sin(this.time_ * 4) * 5
      if (Math.abs(p.x - this.hero.x) > 55 || Math.abs(p.base - this.hero.y) > 100) return true
      const say = (text: string, colour: string) => this.pop(p.x, p.base - 160, text, colour, 34)
      if (p.kind === 'health') {
        this.hero.health = Math.min(this.maxHealth, this.hero.health + balance.pickups.health)
        sfx('pickup_health')
        say(`+${balance.pickups.health} health`, '#a8f07a')
      } else if (p.kind === 'power') {
        this.power = balance.pickups.power_rounds
        sfx('pickup_ammo')
        say('Power rounds', '#7fe3ff')
      } else if (p.kind === 'bomb') {
        this.bombs = Math.min(balance.bomb.max, this.bombs + 1)
        sfx('pickup_ammo', 0.8)
        say('Power bomb', '#7fe3ff')
      } else {
        this.carried.push(p.kind)
        this.hold(p.kind)
        sfx('pickup_ammo')
        say(`${this.stats.name} for this stage`, '#ffd23f')
      }
      p.img.destroy()
      return false
    })
  }

  /** Whoever helps in this stage comes when called with a full charge. */
  private callHelpers(dt: number) {
    this.quiet -= dt
    if (input.ally && !this.helpers.length && hasCompanion(this.d.profile) && this.charge >= balance.companion.charge_defeats && this.phase === 'fight') {
      this.charge = 0
      this.helpers = helpersIn(this.d.stage).map(style => new Helper(this, style))
      sfx('combo', 1.3)
      this.helpers[0].shout('arrive')
    }
    input.ally = false
    this.helpers = this.helpers.filter(h => h.step(dt))
  }

  /** Clears every enemy shot and everything thrown off the screen. */
  private useBomb() {
    if (input.bomb && this.bombs > 0 && this.phase === 'fight') {
      this.bombs--
      this.popShots(this.hero.x, this.hero.y, Infinity)
      for (const h of this.hazards) if (h.wait <= 0) this.burst(h.x, h.y, 'puff', 0.3)
      this.clearHazards()
      this.ring(this.hero.x, this.hero.y - 60, 2 * this.W, 0.6)
      this.light(this.hero.x, this.hero.y - 60, 0x7fe3ff, 700, 0.5, 0.5)
      this.cameras.main.shake(200, 0.004)
      sfx('power_bomb')
    }
    input.bomb = false
  }

  /** Bursts the enemy shots within `r` of a point. */
  popShots(x: number, y: number, r: number) {
    this.bullets = this.bullets.filter(b => {
      if (b.hero || Math.hypot(b.x - x, b.y - y) > r) return true
      this.burst(b.x, b.y, 'puff', 0.3)
      b.img.destroy()
      return false
    })
  }

  private moveCamera(dt: number) {
    if (this.phase === 'go') {
      const next = (this.zone + 1) * this.W
      const want = Phaser.Math.Clamp(this.hero.x - this.W * 0.3, this.camX, next)
      this.camX = Math.min(want, this.camX + HERO.run * 2.2 * dt)
      if (this.camX >= next - 1) {
        this.camX = next
        this.d.hooks.go(false)
        this.startZone(this.zone + 1)
      }
    }
    this.cameras.main.scrollX = this.camX
  }

  private draw() {
    const h = this.hero
    const low = h.health > 0 && h.health <= 30
    lowHealth(low && this.phase === 'fight')
    jetpack(this.phase === 'fight' && (this.helpers.some(h => h.style === 'zay-jetpack') || this.enemies.some(e => e instanceof Flyer && e.here && e.state !== 'dead')))
    const moving = Math.abs(input.move) > 0.1
    const air = !h.grounded
    const hiding = !!this.cover()
    const free = this.phase !== 'down' && this.phase !== 'won' && h.hurt <= 0 && !h.climb && !hiding
    const armed = free && (h.aiming > 0 || (!!input.pointer && this.reload <= 0))
    let pose = 'idle'
    if (this.phase === 'down') pose = 'defeated'
    else if (this.phase === 'won') pose = ''
    else if (h.hurt > 0) pose = 'hit'
    else if (h.climb) pose = h.climb.t < 0.35 ? 'climb-1' : h.climb.t < 0.7 ? 'climb-2' : 'pull-up'
    else if (armed) pose = this.heroBody()
    else if (h.duck) pose = h.aiming > 0 && !hiding ? 'crouch-aim' : 'duck'
    else if (air) pose = h.vy < -250 ? 'jump-up' : h.vy < 250 ? 'jump-peak' : 'fall'
    else if (moving) pose = `run-${this.runFrame()}`
    else if (h.aiming > 0) pose = Math.sin(h.angle) < -0.4 ? 'aim-up' : 'aim'
    else if (this.reload > 0) pose = 'reload'
    if (armed) h.face = Math.cos(h.angle) < 0 ? -1 : 1
    // Three blinks a second at most, the safe limit for flashing.
    const alpha = h.safe > 0.3 && Math.floor(this.time_ * 6) % 2 ? 0.45 : 1
    const depth = h.duck && h.y >= FLOOR ? 4.5 : 6
    const steps = danceSteps(this.look)
    this.heroImg.setTexture(pose ? picture(this.look, pose) : steps[Math.floor(this.time_ * 5) % steps.length]).setPosition(h.x, h.y - this.seat).setFlipX(h.face < 0).setDepth(depth).setAlpha(alpha).setTint(this.chill > 0 ? 0x9fdcff : 0xffffff)
    this.heroArms.setVisible(armed)
    if (armed) {
      const { shoulder, arms, angle } = this.heroAim()
      placeArms(this.heroArms.setTexture(picture(this.look, `arms-${this.gunId}`)).setDepth(depth + 0.1).setAlpha(alpha), arms, shoulder, SCALE, angle, 1)
    }
    if (this.road && this.car) {
      const speed = this.phase === 'down' ? 0 : 520
      engine(speed > 0)
      this.road.tilePositionX = ((this.time_ * speed + this.camX) / this.road.tileScaleX)
      for (const w of this.wheels) w.rotation = this.time_ * 9
      this.car.setPosition(h.x, h.y + 10 + (speed && h.grounded ? Math.sin(this.time_ * 26) * 1.5 : 0))
    }
    this.siren.setAlpha(this.sirenT > 0 ? 0.11 * (1 - Math.cos(this.sirenT * Math.PI * 2)) : 0)

    const g = this.lines.clear()
    for (const h of this.helpers) h.lines(g)
    for (const e of this.enemies) {
      if (e.state === 'dead' || !e.here || e === this.boss) continue
      if (e.id === 'sniper' && (e.state === 'warn' || e.lock) && e.stun <= 0) {
        const { muzzle: m, angle: a } = e.aim
        g.lineStyle(e.lock ? 5 : 2.5, 0xff3b3b, e.lock ? 0.95 : 0.6)
        g.lineBetween(m.x, m.y, m.x + Math.cos(a) * 1700, m.y + Math.sin(a) * 1700)
      }
      if (e.hp < e.rules.hp && e.rise > 0.5) {
        const w = 18 * e.rules.hp
        const y = e.feet - TALL * (e.scale / SCALE) - 24
        g.fillStyle(0x14182b).fillRoundedRect(e.x - w / 2 - 4, y - 4, w + 8, 18, 6)
        for (let i = 0; i < e.hp; i++) g.fillStyle(e.hp <= rulesShieldLeft(e.rules) || !('shield_hp' in e.rules) ? 0xff5a4e : 0x62b6ff).fillRect(e.x - w / 2 + i * 18 + 1, y, 16, 10)
      }
    }
    this.d.hooks.hud(this.readout())
  }

  protected readout(): Hud {
    const h = this.hero
    return {
      health: h.health, maxHealth: this.maxHealth, score: this.run.score, combo: multiplier(this.combo),
      coins: this.d.profile.coins, ammo: this.ammo[this.gunId]!, magazine: this.stats.magazine, reloading: this.reload > 0, power: this.power,
      gun: this.gunId, guns: this.carried.length, chances: this.d.profile.chances,
      ally: hasCompanion(this.d.profile) ? this.charge / balance.companion.charge_defeats : null, allyHere: !!this.helpers.length, bombs: this.bombs,
      boss: this.boss && this.phase === 'fight' && this.boss.up ? { name: TALK[this.stageId].boss, hp: this.boss.hp, full: this.boss.rules.hp } : null,
      bonus: false,
    }
  }

  private glow(x: number, y: number, colour: number, size: number) {
    return this.add.image(x, y, 'glow').setTint(colour).setDisplaySize(size, size).setBlendMode(Phaser.BlendModes.ADD).setVisible(this.d.profile.lights)
  }

  /** One soft pulse of light that fades out. Players can turn these off in Settings. */
  light(x: number, y: number, colour: number, size: number, seconds: number, strength: number) {
    const img = this.glow(x, y, colour, size).setDepth(11).setAlpha(strength)
    this.tweens.add({ targets: img, alpha: 0, duration: seconds * 1000, onComplete: () => img.destroy() })
  }

  burst(x: number, y: number, key: string, seconds: number) {
    const img = this.add.image(x, y, key).setDepth(11).setRotation(Math.random() * 6)
    this.tweens.add({ targets: img, scale: 1.6, alpha: 0, duration: seconds * 1000, onComplete: () => img.destroy() })
    return img
  }

  /** A ring that spreads from a point until it is `size` wide. */
  ring(x: number, y: number, size: number, seconds: number) {
    const img = this.add.image(x, y, 'shockwave').setDepth(11)
    img.setScale(60 / img.width)
    this.tweens.add({ targets: img, scale: size / img.width, alpha: { from: 0.9, to: 0 }, duration: seconds * 1000, onComplete: () => img.destroy() })
  }

  /** The smoke an enemy vanishes in and comes out of. */
  puff(x: number, y: number) {
    const img = this.add.image(x, y, 'smoke_puff').setDepth(8)
    const k = 170 / Math.max(img.width, img.height)
    img.setScale(k)
    this.tweens.add({ targets: img, scale: k * 1.35, alpha: 0, delay: 120, duration: 450, onComplete: () => img.destroy() })
    sfx('hero_jump', 0.6)
  }

  /** Growing smoke that shows where a vanished enemy is about to come out. */
  omen(x: number, y: number, seconds: number) {
    const img = this.add.image(x, y, 'smoke_puff').setDepth(3.8).setAlpha(0.65)
    const k = 110 / Math.max(img.width, img.height)
    this.tweens.add({ targets: img, scale: { from: k * 0.2, to: k }, duration: seconds * 1000, onComplete: () => img.destroy() })
    this.pop(x, y - 40, '!', '#d9a6ff', 44)
  }

  /** Ink that covers a part of the view for a moment, never where the hero stands. */
  private blot() {
    const img = this.add.image(this.W * between(0.4, 0.75), 250, 'shot_ink').setScrollFactor(0).setDepth(10.5).setAlpha(0.6)
    img.setDisplaySize(300, 300 * (img.height / img.width))
    this.tweens.add({ targets: img, alpha: 0, y: 300, delay: 700, duration: 700, onComplete: () => img.destroy() })
  }

  pop(x: number, y: number, text: string, color: string, size: number) {
    const t = this.add.text(x, y, text, { ...FONT, color, fontSize: size, resolution: 2 }).setOrigin(0.5).setDepth(13)
    this.tweens.add({ targets: t, y: y - 46, alpha: { from: 1, to: 0 }, ease: 'Cubic.In', duration: 850, onComplete: () => t.destroy() })
  }
}

/** Pictures loaded for the current stage only. */
const stageArt = new Set<string>()

const GUN_PITCH: Record<GunId, number> = { blaster: 1, scatter: 0.8, rapid: 1.25, longshot: 0.65, boomer: 0.5 }

/** Draws the bolts, flashes, glow and smoke. */
export function makeTextures(scene: Phaser.Scene) {
  const glow = scene.textures.createCanvas('glow', 128, 128)!
  const fade = glow.context.createRadialGradient(64, 64, 0, 64, 64, 64)
  fade.addColorStop(0, '#ffffffff')
  fade.addColorStop(0.35, '#ffffff70')
  fade.addColorStop(1, '#ffffff00')
  glow.context.fillStyle = fade
  glow.context.fillRect(0, 0, 128, 128)
  glow.refresh()
  const g = scene.make.graphics({}, false)
  const bolt = (key: string, glow: number, core: number, w: number) => {
    g.clear().fillStyle(0x14182b).fillRoundedRect(0, 0, w, 16, 8).fillStyle(glow).fillRoundedRect(3, 3, w - 6, 10, 5).fillStyle(core).fillRoundedRect(w / 2, 5, w / 2 - 7, 6, 3)
    g.generateTexture(key, w, 16)
  }
  bolt('bolt-hero', 0xffc21a, 0xfff6c9, 40)
  bolt('bolt-power', 0x2fc6ff, 0xe8fbff, 48)
  bolt('bolt-enemy', 0xff3b30, 0xffd0c4, 34)
  const star = (key: string, colour: number, r: number, spikes: number) => {
    const pts = Array.from({ length: spikes * 2 }, (_, i) => {
      const a = (i * Math.PI) / spikes
      return new Phaser.Math.Vector2(r + Math.cos(a) * (i % 2 ? r * 0.45 : r), r + Math.sin(a) * (i % 2 ? r * 0.45 : r))
    })
    g.clear().fillStyle(colour).fillPoints(pts, true).fillStyle(0xffffff).fillCircle(r, r, r * 0.35)
    g.generateTexture(key, r * 2, r * 2)
  }
  star('flash-hero', 0xffd23f, 26, 7)
  star('flash-enemy', 0xff5a3c, 22, 7)
  star('spark', 0xfff0a0, 24, 5)
  const draw = (key: string, w: number, h: number, paint: () => void) => {
    if (scene.textures.exists(key)) return
    g.clear()
    paint()
    g.generateTexture(key, w, h)
  }
  draw('mark', 110, 26, () => g.fillStyle(0xff3020, 0.35).fillEllipse(55, 13, 104, 22).lineStyle(4, 0xff3020, 0.95).strokeEllipse(55, 13, 104, 22))
  draw('wheel', 44, 44, () => {
    g.fillStyle(0x14182b).fillCircle(22, 22, 22).fillStyle(0x8d99a8).fillCircle(22, 22, 16).fillStyle(0x14182b).fillCircle(22, 22, 5)
    g.lineStyle(4, 0x14182b).lineBetween(22, 6, 22, 38).lineBetween(6, 22, 38, 22)
  })
  // Plain shapes for things whose picture is missing.
  draw('attack', 64, 64, () => g.fillStyle(0x14182b).fillCircle(32, 32, 32).fillStyle(0x9a6b3c).fillCircle(32, 32, 26).fillStyle(0xc99a5c).fillCircle(24, 24, 9))
  g.clear().fillStyle(0xd8d2c4, 0.9).fillCircle(14, 14, 14).generateTexture('puff', 28, 28)
  g.clear().fillStyle(0xffffff, 0.9)
  for (const [x, y, r] of [[34, 40, 26], [62, 34, 28], [86, 46, 22], [56, 58, 26]]) g.fillCircle(x, y, r)
  g.generateTexture('smoke', 112, 90)
  g.destroy()
}
