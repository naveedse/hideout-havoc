// Which pictures exist, and where a character's shoulder and gun barrel are in them.
// art.json is written by scripts/assets.sh from the files in ../design.
import art from './art.json'
import type { EnemyId, GunId } from './rules'

export const SCALE = 0.52 // pictures are half size, so a character stands about 130 units tall
/** The ground point under the body, as a share of the 1000 x 720 picture. */
export const PIVOT = { x: 0.5, y: 690 / 720 }

/** Recorded lines that exist, by file name. */
export const hasVoice = (name: string) => (art.voices as string[]).includes(name)
const files = new Set<string>(art.pictures)
export const hasPicture = (name: string) => files.has(name)
export const picturesOf = (look: string) => art.pictures.filter(p => p.startsWith(`${look}/`))

// The hero's clothes for each stage come as one file: his pictures one after another, in the order of picturesOf().
const packs = art.packs as Record<string, number[]>
const packUrl = (look: string) => `assets/chars/${look}.bin`
const opened = new Map<string, string>()
export const charUrl = (p: string) => opened.get(p) ?? `assets/chars/${p}.webp`
/** The file to fetch before charUrl() works for a look, or '' when nothing more is needed. */
export const closedPack = (look: string) => (packs[look] && !opened.has(`${look}/idle`) ? packUrl(look) : '')
export function openPack(look: string, bytes: ArrayBuffer) {
  let at = 0
  picturesOf(look).forEach((p, i) => opened.set(p, URL.createObjectURL(new Blob([bytes.slice(at, (at += packs[look][i]))], { type: 'image/webp' }))))
}
/** Every file a look, or the whole game, is made of. */
export const filesOf = (look: string) => (packs[look] ? [packUrl(look)] : picturesOf(look).map(p => `assets/chars/${p}.webp`))
export const allPictures = [...Object.keys(packs).map(packUrl), ...art.pictures.filter(p => !packs[p.split('/')[0]]).map(p => `assets/${p.startsWith('art/') ? '' : 'chars/'}${p}.webp`)]

const SUFFIX: Record<string, string> = {
  dockyard: 'dockyard', jungle_camp: 'jungle', desert_fort: 'desert', frozen_outpost: 'frozen',
  pirate_cove: 'pirate', volcano_base: 'volcano', cargo_ship: 'ship', rail_yard: 'rail', office_tower: 'office', grand_hotel: 'hotel', enemy_hq: 'hq',
}
const TYPES = ['scout', 'gunner', 'sniper', 'shield-trooper', 'heavy', 'hero']

/** The folder an enemy type uses in a stage. Without one of its own, it keeps its first look. */
export function lookFor(id: EnemyId, stageId: string) {
  const type = id.replace('_', '-')
  const look = `${type}-${SUFFIX[stageId]}`
  return hasPicture(`${look}/alert`) ? look : type
}

/** The hero's clothes for a stage. */
export const heroLook = (stageId: string) => (hasPicture(`hero-${SUFFIX[stageId]}/idle`) ? `hero-${SUFFIX[stageId]}` : 'hero')
/** A boss without pictures of its own looks like the Heavy. */
export const bossLook = (stageId: string) => (hasPicture(`boss-${stageId}/idle`) ? `boss-${stageId}` : 'heavy')

/** A pose of a look, borrowed from the type's first look when this one doesn't have it. */
export function picture(look: string, pose: string) {
  const type = TYPES.find(t => look.startsWith(t)) ?? look
  return [`${look}/${pose}`, `${type}/${pose}`, `${type}/alert`].find(hasPicture) ?? `${type}/idle`
}

/** Zay's first style uses the pictures he was first drawn with, which also stand in for a style without pictures. */
const FIRST: Record<string, string> = { 'move-1': 'run-1', 'move-2': 'run-2', 'move-3': 'run-3', 'move-4': 'run-4', attack: 'command' }
export const helperPicture = (style: string, pose: string) => (hasPicture(`${style}/${pose}`) ? `${style}/${pose}` : `companion/${FIRST[pose] ?? pose}`)

/** The victory dance, in the order of design/characters/poses.json. */
export const danceSteps = (look: string) => [1, 2, 1, 2, 3, 6, 4, 5].map(i => picture(look, `dance-${i}`))

type XY = number[]
/** Points in pixels on the 1000 x 720 pictures. */
const rig = art.rig.characters as Record<string, { bodies: Record<string, { shoulder: XY }>; arms: Record<string, { pivot: XY; muzzle: XY }> }>

const rigOf = (look: string) => rig[look] ?? rig[look.startsWith('hero') ? 'hero' : 'heavy']

/** Origin of the arms picture, and how far ahead of (reach) and below (rise) the shoulder its muzzle is, at half size. */
export type Arms = { originX: number; originY: number; reach: number; rise: number }
export function armsFor(look: string, gun?: GunId): Arms {
  const { pivot, muzzle } = rigOf(look).arms[gun ? `arms-${gun}` : 'arms']
  return {
    originX: pivot[0] / 1000, originY: pivot[1] / 720,
    reach: Math.abs(muzzle[0] - pivot[0]) / 2, rise: (muzzle[1] - pivot[1]) / 2,
  }
}

/** The shoulder in half-size pixels from the ground point. */
export function bodyShoulder(look: string, body: string) {
  const [x, y] = (rigOf(look).bodies[body] ?? rigOf(look).bodies['body-aim']).shoulder
  return { x: (x - 500) / 2, y: (y - 690) / 2 }
}
