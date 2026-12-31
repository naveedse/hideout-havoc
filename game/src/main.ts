import '@fontsource/lilita-one'
import './style.css'
import Phaser from 'phaser'
import { allPictures, charUrl, filesOf, hasPicture, hasVoice, heroLook, picturesOf } from './art'
import { applyBonus, applyClear, balance, BONUSES, bonusOpen, buyUpgrade, CHANCES, GUNS, hasCompanion, introducedIn, isOpen, STAGES, starsFor, takeGun, type Profile, type GunId, type RunResult, type UpgradeId } from './rules'
import { addRun, loadProfile, saveProfile, topRuns } from './save'
import { applySettings, audioUrl, duckMusic, initSound, music, pauseVoice, SFX, sfx } from './sound'
import { LAYOUT } from './stages'
import { input, makeTextures, Play, resetInput, stageFiles, type Hooks } from './play'
import { Bonus, type BonusId } from './bonus'
import { startAnalytics, stopAnalytics, track } from './analytics'
import * as online from './online'
import * as ui from './ui'

const frame = document.querySelector<HTMLElement>('#frame')!
const hudEl = document.querySelector<HTMLElement>('#hud')!

// Inside another page's frame the size can still be 0 when the game starts, and the view below is worked out only once.
while (!innerWidth || !innerHeight) await new Promise(ok => setTimeout(ok, 50))
// The view is always 720 units high and as wide as the phone, within limits.
const long = Math.max(innerWidth, innerHeight), short = Math.min(innerWidth, innerHeight)
const W = Math.round(Phaser.Math.Clamp((720 * long) / short, 1280, 1600))
const K = Phaser.Math.Clamp((short * devicePixelRatio) / 720, 1, 1.5) // extra sharpness on dense screens
const fit = () => {
  const s = Math.min(innerWidth / W, innerHeight / 720)
  frame.style.width = `${W}px`
  frame.style.setProperty('--s', `${s}`)
}
addEventListener('resize', fit)
fit()

let profile: Profile
let saved = true
let stage = 0
/** The bonus stage being played, or -1. */
let bonus = -1
let result: RunResult | null = null
let shopFrom: 'home' | 'map' = 'home'
let shopTab = 'guns'

const save = () => {
  if (saved) saveProfile(profile).catch(e => { console.error('Could not save', e); saved = false })
}

function mute() {
  profile.muted = !profile.muted
  applySettings()
  ui.muteButton(profile)
  save()
}

/** With flashing lights off, the low-health warning stays steady: see .calm in style.css. */
const applyLights = () => document.body.classList.toggle('calm', !profile.lights)

const newRun = () => { profile.chances = CHANCES; save() }

/** Loads what every screen needs and stays alive to host the sound. */
class Boot extends Phaser.Scene {
  constructor() { super('boot') }
  preload() {
    this.load.on('progress', ui.loading)
    this.load.once('complete', () => this.load.off('progress', ui.loading)) // this scene loads music later, behind the screens
    for (const s of SFX) this.load.audio(s, audioUrl(`sfx/${s}`))
    for (const v of Object.keys(balance.companion.shouts)) if (hasVoice(v)) this.load.audio(v, audioUrl(`voices/${v}`))
    for (const p of [...picturesOf('hero'), ...picturesOf('companion')]) this.load.image(p, charUrl(p))
    for (const p of ['knife', 'feather']) this.load.image(p, `assets/art/ui/${p}.webp`)
    this.load.image('vintage_car', 'assets/art/vehicles/vintage_car.webp')
    for (const p of ['drone', 'drone-zap']) this.load.image(p, `assets/art/companion/${p}.webp`)
    for (const p of ['shockwave', 'smoke_puff', 'boom_ball', 'water_balloon', 'bubble', 'jetpack', 'jetpack_flame', 'shot_ice', 'shot_fire', 'shot_electric', 'shot_ink'])
      this.load.image(p, `assets/art/effects/${p}.webp`)
    for (const p of ['drum', 'drum_hit', 'drum_open']) if (hasPicture(`art/hideouts/${p}`)) this.load.image(p, `assets/art/hideouts/${p}.webp`)
    for (const p of ['health_pack', 'power_rounds', 'power_bomb', ...GUNS.map(g => `gun-${g.id}`)]) this.load.image(p, `assets/art/ui/${p}.webp`)
  }
  async create() {
    makeTextures(this)
    await document.fonts.load('40px "Lilita One"')
    const loaded = await loadProfile()
    profile = loaded.profile
    saved = loaded.saved
    navigator.storage?.persist?.().catch(() => {}) // asks the browser not to clear the save; a refusal is fine
    online.sendProgress(profile)
    initSound(this, profile)
    applyLights()
    ui.muteButton(profile)
    document.querySelector<HTMLElement>('#mute')!.onclick = mute
    addEventListener('keydown', e => { if (e.code === 'KeyM' && !(e.target as HTMLElement).closest('input, textarea') && !e.repeat && !e.metaKey && !e.ctrlKey) mute() })
    ui.buildHud(pause)
    // Fetch the menu pictures now, so no screen opens with gaps.
    for (const n of ['map-12', 'star', 'star_empty', 'lock', 'chest_open', 'vest', 'stopwatch', 'magazine', 'heart', 'author', 'companion'])
      new Image().src = `assets/art/ui/${n}.webp`
    home()
    startAnalytics()
    if (import.meta.env.PROD) fetchAhead().catch(() => {})
  }
}

/** Fills the browser's cache with every stage, the next one first, so stages open without a wait. */
async function fetchAhead() {
  const next = Math.max(0, STAGES.findIndex((_, i) => !profile.stars[i]))
  const stages = [...STAGES.keys()].sort((a, b) => +(a < next) - +(b < next) || a - b)
  const urls = new Set(stages.flatMap(i => {
    const { pictures, voices } = stageFiles(i)
    return [...filesOf(heroLook(STAGES[i].id)), ...pictures.values(), ...voices.map(v => audioUrl(`voices/${v}`)), audioUrl(`music/${LAYOUT[i].music}`)]
  }))
  for (const m of ['stage_clear', 'dance_loop', 'game_over', 'bonus_loop']) urls.add(audioUrl(`music/${m}`))
  for (const url of allPictures) urls.add(url)
  // On a data-saving connection only the next stage comes early.
  const saving = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData
  const queue = [...urls].slice(0, saving ? 100 : undefined)
  // Six at a time and at low priority, so a stage the player opens meanwhile goes first.
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let url; (url = queue.shift());) await fetch(url, { priority: 'low' }).then(r => r.blob()).catch(() => {})
  }))
}


const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#14182b',
  scale: { mode: Phaser.Scale.NONE, width: Math.round(W * K), height: Math.round(720 * K), zoom: 1 / K },
  input: { mouse: false, touch: false, keyboard: false, gamepad: false },
  scene: [Boot, Play, Bonus],
})

const scene = () => (bonus < 0 ? 'play' : 'bonus')
const playing = () => game.scene.isActive(scene())
const running = () => playing() || game.scene.isPaused(scene())

function leaveStage() {
  if (running()) game.scene.stop(scene())
  bonus = -1
  hudEl.hidden = true
  duckMusic(false)
}

function home() {
  leaveStage()
  music('menu_loop')
  ui.home(profile, saved)
}

function begin(i: number) {
  if (!isOpen(profile, i)) return
  leaveStage()
  stage = i
  result = null
  resetInput()
  ui.loading(0)
  hudEl.hidden = false
  ui.go(false)
  ui.helper(stage)
  track('level_start', { level_name: STAGES[stage].name })
  game.scene.start('play', { stage, profile, hooks, view: { w: W, k: K } })
}

/** A bonus stage plays in the clothes of the stage before it. */
function beginBonus(i: number) {
  if (!BONUSES[i] || !bonusOpen(profile, i)) return
  leaveStage()
  bonus = i
  resetInput()
  ui.loading(0)
  hudEl.hidden = false
  ui.go(false)
  game.scene.start('bonus', { stage: BONUSES[i].after_stage - 1, bonus: BONUSES[i].id as BonusId, profile, view: { w: W, k: K }, hooks: { ...hooks, clear: (r: RunResult) => endBonus(i, r) } })
}

function endBonus(i: number, r: RunResult) {
  leaveStage()
  const paid = applyBonus(profile, i, r.score)
  save()
  online.sendProgress(profile)
  ui.bonusDone(i, r.score, paid)
  setTimeout(() => sfx('chest_open'), 600)
}

function pause() {
  if (!playing()) return
  game.scene.pause(scene())
  resetInput()
  duckMusic(true)
  pauseVoice(true)
  ui.paused(profile)
}

function resume() {
  ui.show('')
  duckMusic((game.scene.getScene(scene()) as Play).talking)
  pauseVoice(false)
  game.scene.resume(scene())
}

const hooks: Hooks = {
  loading: ui.loading,
  ready() {
    ui.show('')
    if (bonus < 0 && stage === 0 && !profile.stars[0])
      setTimeout(() => playing() && ui.message(document.body.classList.contains('touch')
        ? 'Left stick: run, duck. Right stick: fire.'
        : 'A D: run. S: duck. Space: jump. Mouse: fire.', 5), 1900)
  },
  hud: ui.hud,
  message: ui.message,
  say: ui.say,
  go: ui.go,
  hurt: ui.hurt,
  zoneCleared: save,
  down(r) {
    result = r
    game.scene.pause('play')
    save()
    music('game_over', false)
    ui.gameOver(profile, stage, r)
    // The run is over, even if the player closes the page here.
    if (!profile.chances) {
      track('level_end', { level_name: STAGES[stage].name, success: false })
      newRun()
    }
  },
  clear(r) {
    leaveStage()
    track('level_end', { level_name: STAGES[stage].name, success: true })
    const before = hasCompanion(profile)
    const got = { ...applyClear(profile, stage, r), companion: !before && hasCompanion(profile) }
    if (stage === STAGES.length - 1) profile.chances = CHANCES
    save()
    online.sendProgress(profile)
    if (saved) addRun(stage, got.total, starsFor(r)).catch(e => console.error('Could not record the run', e))
    music('stage_clear', false, 'dance_loop')
    ui.clear(profile, stage, r, got)
    for (let i = 0; i < got.stars; i++) setTimeout(() => sfx('star', 1 + i * 0.12), 500 + i * 350)
    setTimeout(() => sfx('chest_open'), 1700)
  },
}

/** The stage waiting behind the first look at how to play. */
let afterHow = ''

const actions: Record<string, (arg: string) => void> = {
  home,
  play: () => {
    const next = STAGES.findIndex((_, i) => !profile.stars[i])
    actions.stage(`${next < 0 ? STAGES.length - 1 : next}`)
  },
  map: () => { leaveStage(); music('menu_loop'); ui.map(profile) },
  shop: tab => { shopTab = tab; ui.shop(profile, tab) },
  author: ui.author,
  back: () => (shopFrom === 'map' ? actions.map('') : home()),
  settings: () => ui.settings(profile),
  rewards: async () => ui.rewards(profile, await topRuns(5).catch(() => [])),
  players: async () => {
    const list = await online.ranking(profile).catch((e: Error) => e.message)
    if (document.querySelector('.panel .tab')) ui.players(list) // unless the player has left the screen meanwhile
  },
  feedback: () => ui.feedback(),
  stage: arg => {
    const i = +arg
    if (!isOpen(profile, i)) return sfx('ui_locked')
    // Game sites want new players in the game at once. The first stage's own hints and How to play cover the rest.
    if (online.PORTAL && i === 0) return begin(i)
    if (!profile.taught && !online.PORTAL) { afterHow = arg; return ui.how('Start') }
    if (profile.stars[i] || !introducedIn(i)) return begin(i)
    leaveStage()
    music('menu_loop')
    sfx('enemy_unlock')
    ui.newEnemy(i)
  },
  begin: arg => begin(+arg),
  how: () => ui.how('Done'),
  howdone: () => {
    const next = afterHow
    afterHow = ''
    profile.taught = true
    save()
    if (running()) ui.paused(profile)
    else if (next) actions.stage(next)
    else home()
  },
  bonus: arg => beginBonus(+arg),
  buy: arg => {
    if (!buyUpgrade(profile, arg as UpgradeId)) return sfx('ui_locked')
    sfx('shop_buy')
    save()
    ui.shop(profile, shopTab)
  },
  gun: arg => {
    const owned = profile.guns.includes(arg as GunId)
    if (!takeGun(profile, arg as GunId)) return sfx('ui_locked')
    sfx(owned ? 'hero_reload' : 'shop_buy')
    save()
    ui.shop(profile, shopTab)
  },
  toggle: arg => {
    const key = arg as 'sound' | 'music' | 'lights'
    profile[key] = !profile[key]
    applySettings()
    applyLights()
    save()
    if (running()) ui.paused(profile)
    else ui.settings(profile)
    document.querySelector<HTMLElement>(`[data-action="toggle:${key}"]`)?.focus()
  },
  resume,
  // Giving up a stage ends the run, so the next one starts with every chance again.
  restart: () => { if (bonus >= 0) return beginBonus(bonus); newRun(); begin(stage) },
  quit: () => { if (bonus < 0) newRun(); actions.map('') },
  continue: () => {
    if (!result || !profile.chances) return sfx('ui_locked')
    result = null
    resetInput()
    resume()
    ;(game.scene.getScene('play') as Play).revive()
    save()
  },
  victory: () => { music('stage_clear', false, 'dance_loop'); ui.victory(profile) },
}

/** What the player had pressed when the game asked them to register. */
let afterJoining = 'play'

const forms: Record<string, (f: FormData) => Promise<void>> = {
  async register(f) {
    const age = Number(f.get('age'))
    if (age < online.MIN_AGE) { stopAnalytics(); return ui.tooYoung() } // before anything typed leaves the device
    profile.player = await online.register(profile, `${f.get('name')}`, `${f.get('email')}`, age)
    track('sign_up')
    save()
    online.sendProgress(profile)
    actions[afterJoining]('')
  },
  async feedback(f) {
    await online.feedback(profile, `${f.get('message')}`)
    ui.thanks()
  },
}
document.querySelector('#screen')!.addEventListener('submit', async e => {
  e.preventDefault()
  const form = e.target as HTMLFormElement
  const send = form.querySelector<HTMLButtonElement>('button.primary')!
  send.disabled = true
  try { await forms[form.dataset.form!](new FormData(form)) } catch (err) {
    form.querySelector('.error')!.textContent = (err as Error).message
  }
  send.disabled = false
})

document.querySelector('#screen')!.addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-action]')
  if (!b) return
  const [name, arg = ''] = b.dataset.action!.split(':')
  if (!online.PORTAL && !profile.player && ['play', 'map', 'feedback'].includes(name)) { afterJoining = name; sfx('ui_tap'); return ui.register() }
  if (name === 'shop' && !b.classList.contains('tab')) shopFrom = document.querySelector('.spot') ? 'map' : 'home'
  if (!['stage', 'buy', 'gun', 'continue'].includes(name)) sfx(['home', 'back', 'quit'].includes(name) ? 'ui_back' : 'ui_tap')
  actions[name](arg)
})

// A call, an app switch or turning the phone upright pauses the game.
document.addEventListener('visibilitychange', () => document.hidden && pause())
matchMedia('(orientation: portrait) and (pointer: coarse)').addEventListener('change', e => e.matches && pause())
document.addEventListener('contextmenu', e => e.preventDefault())
if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch')

// For play-testing from the browser console. Not in the published build.
if (import.meta.env.DEV) Object.assign(window, { hh: { game, actions, input, profile: () => profile } })
