import type Phaser from 'phaser'
import type { Profile } from './rules'

export const SFX = [
  'hero_shoot', 'hero_jump', 'hero_reload', 'hero_empty', 'hero_hit', 'hero_low_health', 'hero_down',
  'enemy_popup', 'scout_shoot', 'gunner_shoot', 'sniper_charge', 'sniper_shoot', 'shield_block', 'shield_break',
  'heavy_shoot', 'heavy_step', 'hideout_hit', 'enemy_hit', 'enemy_defeat', 'coin', 'pickup_health', 'pickup_ammo',
  'power_bomb', 'enemy_vanish', 'enemy_appear', 'jetpack_loop', 'boom_ball', 'bubble_pop', 'robot_stomp', 'water_splash', 'lightning_zap',
  'target_hit', 'balloon_pop', 'gem', 'piggy_burst',
  'knife_throw', 'parrot_squawk', 'car_engine_loop', 'combo', 'star', 'chest_open', 'enemy_unlock', 'ui_tap', 'ui_back', 'ui_locked', 'shop_buy',
] as const
export type Sfx = (typeof SFX)[number]

const MUSIC_VOLUME = 0.55
const QUIET: Partial<Record<Sfx, number>> = { hideout_hit: 0.45, hero_shoot: 0.6 }
/** Seconds skipped at the start, so the loudest moment of the bomb meets its shockwave. */
const SKIP: Partial<Record<Sfx, number>> = { power_bomb: 0.45 }

let scene: Phaser.Scene
let settings: Profile
let wanted = ''
let track: Phaser.Sound.WebAudioSound | undefined
const loops = new Map<Sfx, Phaser.Sound.BaseSound>()
let ducked = false

export const audioUrl = (path: string) => `assets/${path}.m4a`

/** `host` is a scene that never stops, so music can keep loading and playing between screens. */
export function initSound(host: Phaser.Scene, profile: Profile) {
  scene = host
  settings = profile
  applySettings()
}

export function sfx(name: Sfx, rate = 1) {
  if (settings.sound) scene.sound.play(name, { volume: 0.9 * (QUIET[name] ?? 1), rate, seek: SKIP[name] ?? 0 })
}

/** Speaks a line and returns its length in seconds: 0 when it can't be heard. null stops whoever is talking. */
let speaking: Phaser.Sound.BaseSound | undefined
export function voice(name: string | null) {
  speaking?.destroy()
  speaking = undefined
  if (!name || !settings.sound || !scene.cache.audio.exists(name)) return 0
  speaking = scene.sound.add(name, { volume: 1 })
  speaking.play()
  return speaking.duration
}
export const pauseVoice = (on: boolean) => { on ? speaking?.pause() : speaking?.resume() }

const musicVolume = () => (settings.music ? MUSIC_VOLUME * (ducked ? 0.35 : 1) : 0)

/** `next` is a loop that takes over when a piece that plays once has ended. */
export function music(name: string, loop = true, next?: string) {
  if (wanted === name && track?.isPlaying) return
  wanted = name
  track?.destroy()
  track = undefined
  const start = () => {
    // Another screen may have asked for different music while this one was loading.
    if (wanted !== name || track) return
    track = scene.sound.add(name, { loop, volume: musicVolume() }) as Phaser.Sound.WebAudioSound
    track.play()
    if (next) track.once('complete', () => wanted === name && music(next))
  }
  if (scene.cache.audio.exists(name)) return start()
  scene.load.audio(name, audioUrl(`music/${name}`))
  scene.load.once(`filecomplete-audio-${name}`, start)
  scene.load.start()
}

export function duckMusic(on: boolean) {
  ducked = on
  applySettings()
}

function loop(name: Sfx, on: boolean, volume: number) {
  let sound = loops.get(name)
  if (!on || !settings.sound) return void sound?.stop()
  if (!sound) loops.set(name, (sound = scene.sound.add(name, { loop: true, volume })))
  if (!sound.isPlaying) sound.play()
}
export const lowHealth = (on: boolean) => loop('hero_low_health', on, 0.7)
export const jetpack = (on: boolean) => loop('jetpack_loop', on, 0.25)
export const engine = (on: boolean) => loop('car_engine_loop', on, 0.3)

export function applySettings() {
  scene.sound.mute = settings.muted
  track?.setVolume(musicVolume())
  if (!settings.sound) for (const sound of loops.values()) sound.stop()
}
