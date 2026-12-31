// Where things stand and how fast they move. Change numbers here to rearrange a stage;
// who appears and how tough they are is in game-balance.json.
import type { FoeId } from './rules'

export const VIEW_H = 720
export const FLOOR = 612
export const PLATFORM = 190

export const HERO = { run: 300, jump: 820, gravity: 2200, bullet: 2200, reach: 85, climb: 0.32 }
export const BULLET_SPEED: Record<FoeId, number> = { scout: 380, gunner: 500, sniper: 1100, shield_trooper: 430, heavy: 480, boss: 480, parrot: 360 }
/** How high the flat wagons in the Rail Yard carry everything above the road. */
export const LIFT = 64

/**
 * behind: the enemy rises from behind the piece. inside: it rises in an opening. door: it steps out in full.
 * lip: height of the edge it rises above, when that isn't the top of the picture.
 * top: height the hero can stand at, for pieces solid enough to climb.
 */
export type Kind = { w: number; h: number; mode: 'behind' | 'inside' | 'door'; lip?: number; top?: number }
export const KINDS = {
  crates: { w: 150, h: 100, mode: 'behind', top: 88 },
  dumpsters: { w: 170, h: 190, mode: 'inside', lip: 86 },
  windows: { w: 150, h: 170, mode: 'inside', lip: 33 },
  containers: { w: 230, h: 120, mode: 'behind', top: 117 },
  barrels: { w: 130, h: 100, mode: 'behind', top: 90 },
  cranes: { w: 200, h: 380, mode: 'inside', lip: 243 },
  bushes: { w: 170, h: 105, mode: 'behind' },
  huts: { w: 230, h: 210, mode: 'inside', lip: 19, top: 196 },
  watchtowers: { w: 190, h: 380, mode: 'inside', lip: 240 },
  sandbags: { w: 170, h: 90, mode: 'behind', top: 86 },
  trenches: { w: 190, h: 55, mode: 'behind' },
  ruins: { w: 160, h: 110, mode: 'behind', lip: 88, top: 86 },
  desks: { w: 180, h: 100, mode: 'behind', top: 97 },
  vents: { w: 160, h: 150, mode: 'inside', lip: 23 },
  snow_walls: { w: 175, h: 100, mode: 'behind', top: 92 },
  igloos: { w: 282, h: 220, mode: 'inside', lip: 14, top: 208 },
  supply_sleds: { w: 180, h: 110, mode: 'behind', top: 98 },
  rum_barrels: { w: 138, h: 100, mode: 'behind', top: 90 },
  rowboats: { w: 205, h: 92, mode: 'behind', top: 78 },
  cannon_walls: { w: 180, h: 102, mode: 'behind', top: 94 },
  lava_rocks: { w: 180, h: 112, mode: 'behind', lip: 92, top: 92 },
  steel_bunkers: { w: 268, h: 200, mode: 'inside', lip: 12, top: 190 },
  pipes: { w: 190, h: 185, mode: 'inside', lip: 42, top: 178 },
  cargo_nets: { w: 215, h: 100, mode: 'behind', top: 90 },
  lifeboats: { w: 230, h: 100, mode: 'behind', top: 88 },
  ship_funnels: { w: 165, h: 380, mode: 'inside', lip: 208 },
  freight_cars: { w: 300, h: 200, mode: 'inside', lip: 48 },
  signal_boxes: { w: 200, h: 380, mode: 'inside', lip: 196 },
  coal_carts: { w: 180, h: 120, mode: 'behind' },
  cubicles: { w: 170, h: 120, mode: 'behind' },
  photocopiers: { w: 140, h: 117, mode: 'behind', top: 104 },
  filing_cabinets: { w: 190, h: 112, mode: 'behind', top: 106 },
  luggage_trolleys: { w: 155, h: 115, mode: 'behind' },
  reception_desks: { w: 226, h: 115, mode: 'behind', top: 110 },
  dinner_tables: { w: 218, h: 100, mode: 'behind', top: 92 },
  blast_doors: { w: 210, h: 230, mode: 'door' },
} satisfies Record<string, Kind>
export type KindId = keyof typeof KINDS

/** `up` is how far the base is above the floor. PLATFORM draws a walkway under it; other heights hang on the wall. */
export type Spot = { kind: KindId; x: number; up?: number }
const s = (kind: KindId, x: number, up = 0): Spot => ({ kind, x, up })
const P = PLATFORM

// x is measured in a 1280-wide view. Wider phones move everything toward the middle.
// ride: the hero drives a car beside a moving train, so there is no cover to stand behind and nothing to climb.
// throws: what the scouts and the boss throw instead of shooting. In the hotel, the scouts are waiters.
export const LAYOUT: { music: string; cover: KindId; zones: Spot[][]; ride?: true; throws?: 'knife' }[] = [
  {
    music: 'stage1_back_alley_loop', cover: 'crates',
    zones: [
      [s('crates', 620), s('crates', 790), s('crates', 960)],
      [s('crates', 590), s('dumpsters', 760), s('dumpsters', 950), s('crates', 1130, P)],
      [s('crates', 580), s('dumpsters', 760), s('crates', 940), s('windows', 850, 260), s('windows', 1080, 260)],
    ],
  },
  {
    music: 'stage2_dockyard_loop', cover: 'barrels',
    zones: [
      [s('barrels', 600), s('barrels', 770), s('barrels', 940), s('barrels', 1130, P)],
      [s('barrels', 580), s('containers', 800), s('barrels', 980), s('containers', 1130, P)],
      [s('barrels', 560), s('containers', 740), s('cranes', 950), s('barrels', 1140, P)],
    ],
  },
  {
    music: 'stage3_jungle_camp_loop', cover: 'sandbags',
    zones: [
      [s('bushes', 580), s('bushes', 770), s('huts', 970), s('bushes', 1170, P)],
      [s('bushes', 570), s('huts', 770), s('watchtowers', 980), s('bushes', 1160, P)],
      [s('bushes', 560), s('watchtowers', 740), s('huts', 940), s('watchtowers', 1140)],
    ],
  },
  {
    music: 'stage4_desert_fort_loop', cover: 'sandbags',
    zones: [
      [s('sandbags', 570), s('ruins', 760), s('sandbags', 950), s('ruins', 1140, P)],
      [s('trenches', 570), s('sandbags', 770), s('ruins', 960), s('sandbags', 1150, P)],
      [s('trenches', 550), s('trenches', 760), s('sandbags', 960), s('ruins', 1140, P), s('sandbags', 850, P)],
    ],
  },
  {
    music: 'stage_frozen_outpost_loop', cover: 'snow_walls',
    zones: [
      [s('snow_walls', 570), s('igloos', 770), s('snow_walls', 970), s('supply_sleds', 1150, P)],
      [s('supply_sleds', 570), s('igloos', 780), s('snow_walls', 980), s('snow_walls', 1150, P)],
      [s('snow_walls', 550), s('supply_sleds', 750), s('igloos', 950), s('snow_walls', 1150, P), s('supply_sleds', 740, P)],
    ],
  },
  {
    music: 'stage_pirate_cove_loop', cover: 'rum_barrels',
    zones: [
      [s('rum_barrels', 570), s('rowboats', 760), s('rum_barrels', 950), s('cannon_walls', 1140, P)],
      [s('rowboats', 580), s('cannon_walls', 790), s('rum_barrels', 980), s('rum_barrels', 1150, P)],
      [s('rum_barrels', 550), s('cannon_walls', 730), s('rowboats', 950), s('rum_barrels', 1150, P), s('cannon_walls', 850, P)],
    ],
  },
  {
    music: 'stage_volcano_base_loop', cover: 'lava_rocks',
    zones: [
      [s('lava_rocks', 570), s('steel_bunkers', 780), s('pipes', 980), s('lava_rocks', 1150, P)],
      [s('pipes', 560), s('lava_rocks', 740), s('steel_bunkers', 950), s('pipes', 1150, P)],
      [s('lava_rocks', 550), s('steel_bunkers', 750), s('lava_rocks', 960), s('pipes', 1165, P), s('lava_rocks', 965, P)],
    ],
  },
  {
    music: 'stage_cargo_ship_loop', cover: 'cargo_nets',
    zones: [
      [s('cargo_nets', 570), s('lifeboats', 770), s('cargo_nets', 980), s('cargo_nets', 1150, P)],
      [s('lifeboats', 580), s('ship_funnels', 790), s('cargo_nets', 970), s('lifeboats', 1140, P)],
      [s('cargo_nets', 550), s('ship_funnels', 730), s('lifeboats', 940), s('cargo_nets', 1150, P)],
    ],
  },
  {
    music: 'stage_rail_yard_loop', cover: 'coal_carts', ride: true,
    zones: [
      [s('coal_carts', 580), s('freight_cars', 830), s('coal_carts', 1110)],
      [s('coal_carts', 570), s('signal_boxes', 780), s('freight_cars', 1060)],
      [s('freight_cars', 620), s('signal_boxes', 890), s('coal_carts', 1110)],
    ],
  },
  {
    music: 'stage_office_tower_loop', cover: 'photocopiers',
    zones: [
      [s('cubicles', 570), s('photocopiers', 760), s('cubicles', 960), s('filing_cabinets', 1150, P)],
      [s('photocopiers', 560), s('cubicles', 760), s('filing_cabinets', 960), s('cubicles', 1150, P)],
      [s('cubicles', 550), s('filing_cabinets', 740), s('photocopiers', 930), s('cubicles', 1150, P), s('photocopiers', 850, P)],
    ],
  },
  {
    music: 'stage_grand_hotel_loop', cover: 'luggage_trolleys', throws: 'knife',
    zones: [
      [s('luggage_trolleys', 560), s('reception_desks', 780), s('dinner_tables', 1000), s('luggage_trolleys', 1160, P)],
      [s('dinner_tables', 570), s('luggage_trolleys', 770), s('reception_desks', 990), s('dinner_tables', 1150, P)],
      [s('luggage_trolleys', 550), s('dinner_tables', 740), s('reception_desks', 970), s('luggage_trolleys', 1160, P), s('dinner_tables', 850, P)],
    ],
  },
  {
    music: 'stage5_enemy_hq_loop', cover: 'desks',
    zones: [
      [s('desks', 580), s('desks', 790), s('vents', 690, 270), s('desks', 1000), s('desks', 1150, P)],
      [s('desks', 560), s('vents', 660, 270), s('blast_doors', 780), s('desks', 980), s('desks', 1150, P)],
      [s('desks', 540), s('blast_doors', 760), s('vents', 940, 280), s('desks', 980), s('desks', 1150, P)],
    ],
  },
]

/** Where a zone's two drums stand: one in the first gap, one up on the walkway, or in the last gap if there is none. */
export function drumSpots(spots: Spot[]): { x: number; up: number }[] {
  const low = spots.filter(p => !p.up).map(p => p.x).sort((a, b) => a - b)
  const high = spots.find(p => p.up === PLATFORM)
  return [
    { x: (low[0] + low[1]) / 2, up: 0 },
    high ? { x: high.x - 88, up: PLATFORM } : { x: (low.at(-2)! + low.at(-1)!) / 2, up: 0 },
  ]
}

export const isHigh = (p: Spot) => !!p.up || KINDS[p.kind].h > 300
