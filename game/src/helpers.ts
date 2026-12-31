// Zay and Ibu, the helpers the hero can call. Each stage sends them in a style of its own. Nothing hits them.
import Phaser from 'phaser'
import { helperPicture, PIVOT, SCALE } from './art'
import { box, type Enemy } from './foes'
import type { Play, Point } from './play'
import { balance, type HelperStyle } from './rules'
import { FLOOR, HERO } from './stages'
import { sfx, voice } from './sound'

type Rules = { every_s: number; damage: number; blast?: number; stun_s?: number; targets?: number }
/** Something thrown at an enemy. A bubble floats after its target; the others fall where they were aimed. */
type Ball = { img: Phaser.GameObjects.Image; x: number; y: number; vx: number; vy: number; t: number; target: Enemy }
type Shout = keyof typeof balance.companion.shouts

const FALL = 1500
const centre = (e: Enemy) => { const b = e.hurtbox(); return { x: b.centerX, y: b.centerY } }

export class Helper {
  x: number
  private y = FLOOR
  private face = 1
  private age = 0
  private t = balance.companion.seconds
  private wait = 0.6
  private attack = 0
  private left = false
  private said = ''
  private balls: Ball[] = []
  private bolt: Point[] = []
  private bubble: Phaser.GameObjects.Container | null = null
  private img: Phaser.GameObjects.Image
  private drone: Phaser.GameObjects.Image | null = null
  private rules: Rules
  private flies: boolean

  constructor(private s: Play, readonly style: HelperStyle) {
    this.rules = balance.companion.styles[style]
    this.flies = style === 'zay-jetpack' || style === 'ibu-glider'
    this.x = s.camX - 60
    this.img = s.add.image(this.x, FLOOR, helperPicture(style, 'move-1')).setOrigin(PIVOT.x, PIVOT.y).setScale(SCALE).setDepth(this.flies ? 8 : 5.8)
    if (style === 'zay-drone') {
      this.drone = s.add.image(this.x, FLOOR - 190, 'drone').setDepth(8)
      this.drone.setScale(64 / this.drone.width)
    }
  }

  /** Where the helper wants to be. */
  private goal() {
    const { s, age } = this
    if (this.left) return s.camX - 140
    if (this.flies) return s.camX + s.W * (0.5 + 0.33 * Math.sin(age * 0.9 - 1.2))
    if (this.style === 'zay-hoverboard') return s.camX + s.W * (0.46 + 0.36 * Math.sin(age * 1.5 - 1.2))
    return Math.max(s.camX + 50, s.hero.x - s.hero.face * (this.style === 'ibu-robot' ? 125 : 95))
  }

  /** Returns false once the helper has left. */
  step(dt: number): boolean {
    const { s } = this
    this.age += dt
    this.attack -= dt
    if (s.phase !== 'talk') this.t -= dt
    if (this.t <= 0 && !this.left) { this.left = true; this.shout('leave') }
    const roams = this.flies || this.style === 'zay-hoverboard'
    const waving = this.t < 1.2 && !this.left
    const goal = this.goal(), gap = goal - this.x
    const moving = !waving && Math.abs(gap) > (this.left || roams ? 4 : 40)
    if (moving) {
      this.x += Math.sign(gap) * Math.min(Math.abs(gap), HERO.run * (roams ? 2 : 1.45) * dt)
      this.face = Math.sign(gap)
    } else if (!waving) this.face = s.hero.face
    if (this.flies) this.y = 345 + 16 * Math.sin(this.age * 2.6)

    this.wait -= dt
    if (!this.left && !waving && this.wait <= 0 && s.phase === 'fight') {
      const targets = s.enemies.filter(e => e.up && e.state === 'exposed')
      if (targets.length) {
        this.wait = this.rules.every_s
        this.attack = 0.4
        this.act(targets)
      }
    }
    this.balls = this.balls.filter(b => this.moveBall(b, dt))
    this.draw(moving, waving)
    if (!this.left || Math.abs(gap) > 5) return true
    this.bubble?.destroy()
    this.img.destroy()
    this.drone?.destroy()
    for (const b of this.balls) b.img.destroy()
    return false
  }

  private act(targets: Enemy[]) {
    const { s, rules } = this
    const from = { x: this.x + this.face * 30, y: this.y - 75 }
    const at = centre(targets[0])
    switch (this.style) {
      case 'zay-drone':
      case 'zay-hoverboard': {
        const hit = targets.slice(0, rules.targets ?? 1)
        this.bolt = [this.drone ? { x: this.drone.x, y: this.drone.y } : from, ...hit.map(centre)]
        sfx('lightning_zap')
        for (const e of hit) {
          const c = centre(e)
          s.light(c.x, c.y, 0x4fd0ff, 170, 0.25, 0.5)
          this.hit(e)
        }
        return
      }
      case 'ibu-robot':
        s.ring(this.x, FLOOR, 420, 0.4)
        s.cameras.main.shake(120, 0.003)
        sfx('robot_stomp')
        for (const e of targets) e.freeze(rules.stun_s!, false)
        return this.hit(targets[0])
      case 'ibu-bubbles':
        sfx('hero_jump', 1.8)
        return this.launch('bubble', 74, from, { x: 0, y: 0 }, 3, targets[0])
      default: {
        // Thrown so that it reaches the target after `time` seconds.
        const time = 0.55
        sfx('hero_jump', 0.8)
        if (this.style === 'zay-jetpack') this.shout('bomb')
        this.launch(this.style === 'zay-jetpack' ? 'boom_ball' : 'water_balloon', 50, from,
          { x: (at.x - from.x) / time, y: (at.y - from.y) / time - (FALL * time) / 2 }, time, targets[0])
      }
    }
  }

  private launch(key: string, size: number, from: Point, v: Point, t: number, target: Enemy) {
    const img = this.s.add.image(from.x, from.y, key).setDepth(9)
    img.setScale(size / Math.max(img.width, img.height))
    this.balls.push({ img, ...from, vx: v.x, vy: v.y, t, target })
  }

  private moveBall(b: Ball, dt: number): boolean {
    const { s, rules } = this
    b.t -= dt
    let done = b.t <= 0
    if (this.style === 'ibu-bubbles') {
      if (b.target.up) {
        const to = centre(b.target), far = Math.hypot(to.x - b.x, to.y - b.y) || 1
        b.vx = ((to.x - b.x) / far) * 430
        b.vy = ((to.y - b.y) / far) * 430
      }
      s.popShots(b.x, b.y, 48)
      if (b.target.up && Phaser.Geom.Rectangle.Overlaps(b.target.hurtbox(), box(b.x - 20, b.y - 20, 40, 40))) {
        done = true
        b.target.freeze(rules.stun_s!, true)
        this.hit(b.target)
      }
      if (done) { s.burst(b.x, b.y, 'puff', 0.25); sfx('bubble_pop') }
    } else {
      b.vy += FALL * dt
      b.img.rotation += 5 * dt
      if (done && this.style === 'zay-jetpack') { sfx('boom_ball'); if (s.explode(b.x, b.y, rules.blast!, rules.damage)) this.shout('hit') }
      else if (done) {
        s.burst(b.x, b.y, 'smoke', 0.45).setTint(0x7fd4ff)
        sfx('water_splash')
        for (const e of s.enemies) {
          if (!e.up) continue
          const c = centre(e)
          if (Math.hypot(c.x - b.x, c.y - b.y) > rules.blast!) continue
          e.freeze(rules.stun_s!, false)
          this.hit(e)
        }
      }
    }
    b.x += b.vx * dt
    b.y += b.vy * dt
    b.img.setPosition(b.x, b.y)
    if (done) b.img.destroy()
    return !done
  }

  private hit(e: Enemy) {
    this.s.hitEnemy(e, this.rules.damage)
    this.shout('hit')
  }

  private draw(moving: boolean, waving: boolean) {
    const { s, style } = this
    const step = Math.floor(this.age * (moving && !this.flies ? 9 : 4))
    const pose = waving ? 'wave' : s.phase === 'won' ? 'cheer' : this.attack > 0 ? 'attack' : moving || this.flies || style === 'zay-hoverboard' ? `move-${(step % (this.drone ? 4 : 2)) + 1}` : this.drone ? 'idle' : 'move-1'
    this.img.setTexture(helperPicture(style, pose)).setPosition(this.x, this.y).setFlipX(this.face < 0)
    const zap = this.drone && this.attack > 0.2
    this.drone?.setTexture(zap ? 'drone-zap' : 'drone').setPosition(this.x + this.face * 34, FLOOR - 178 + Math.sin(this.age * 3) * 8).setFlipX(this.face < 0)
    this.bubble?.setPosition(Phaser.Math.Clamp(this.x, s.camX + 130, s.camX + s.W - 130), this.y - (this.drone ? 232 : 185))
  }

  /** The lightning, drawn over everything else. */
  lines(g: Phaser.GameObjects.Graphics) {
    if (this.attack <= 0.2) return
    this.bolt.slice(1).forEach((to, n) => {
      const from = this.bolt[n]
      const pts = [0, 1, 2, 3, 4, 5].map(i => {
        const off = i % 5 ? (i % 2 ? 11 : -11) : 0
        return new Phaser.Math.Vector2(from.x + ((to.x - from.x) * i) / 5 + off, from.y + ((to.y - from.y) * i) / 5 + off)
      })
      g.lineStyle(10, 0x2fa8ff, 0.5).strokePoints(pts).lineStyle(4, 0xe8fbff, 1).strokePoints(pts)
    })
  }

  hush() { this.bubble?.setVisible(false) }

  /** Calls out in a small bubble, but not while the hero and a boss are talking, or right after another shout. */
  shout(what: 'arrive' | 'hit' | 'bomb' | 'leave') {
    const { s } = this
    if (s.phase === 'talk' || ((what === 'hit' || what === 'bomb') && s.quiet > 0)) return
    // Some lines only suit one style, such as "Stomp stomp!" for the robot.
    const only = balance.companion.shout_only as Partial<Record<Shout, string>>
    const all: Shout[] = what === 'arrive' && s.helpers.length > 1 ? ['zay-ibu']
      : (Object.keys(balance.companion.shouts) as Shout[]).filter(id => id.startsWith(`${this.style.slice(0, 3)}-${what}`) && id !== this.said && (only[id] ?? this.style) === this.style)
    const id = Phaser.Utils.Array.GetRandom(all)
    this.said = id
    s.quiet = balance.companion.shout_gap_s
    this.bubble?.destroy()
    const text = s.add.text(0, 0, balance.companion.shouts[id], { fontFamily: 'Lilita One', color: '#14182b', fontSize: 27, resolution: 2 }).setOrigin(0.5)
    const w = text.width + 34
    const back = s.add.graphics().fillStyle(0x14182b).fillRoundedRect(-w / 2 - 4, -26, w + 8, 52, 18).fillTriangle(-13, 24, 13, 24, 0, 42)
      .fillStyle(0xffffff).fillRoundedRect(-w / 2, -22, w, 44, 14).fillTriangle(-8, 21, 8, 21, 0, 34)
    const bubble = (this.bubble = s.add.container(this.x, -200, [back, text]).setDepth(12.5))
    s.tweens.add({ targets: bubble, alpha: 0, delay: 1200, duration: 200, onComplete: () => { bubble.destroy(); if (this.bubble === bubble) this.bubble = null } })
    voice(id)
  }
}
