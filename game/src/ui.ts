// Everything drawn as HTML: menus, the in-game readouts and the touch controls.
import { charUrl, danceSteps, heroLook, lookFor, picture } from './art'
import {
  accuracy, AWARDS, balance, bonusAfter, BONUSES, bonusOpen, CHANCES, GUNS, gunStats, helpersIn, introducedIn, isOpen, maxHealth, MAX_LEVEL, STAGES, upgradePrice,
  type EnemyId, type GunId, type Profile, type RunResult, type UpgradeId,
} from './rules'
import type { Run } from './save'
import { MIN_AGE, PORTAL, type Ranked } from './online'
import { input, type Bubble, type Hud } from './play'

const $ = <T extends HTMLElement>(q: string) => document.querySelector<T>(q)!
const num = (n: number) => n.toLocaleString('en-US')
const icon = (name: string, cls = '') => `<img class="icon ${cls}" src="assets/art/ui/${name}.webp" alt="" />`
const btn = (action: string, label: string, cls = '', attrs = '') =>
  `<button data-action="${action}" class="${cls}" ${attrs}>${label}</button>`
const coins = (p: Profile, tag = 'div') => `<${tag} class="chip coins">${icon('coin')}<b>${num(p.coins)}</b></${tag}>`
const stars = (n: number) =>
  `<span class="stars" role="img" aria-label="${n} of 3 stars">${[1, 2, 3].map(i => icon(i <= n ? 'star' : 'star_empty')).join('')}</span>`

/** One pose, `size` units tall. */
const pose = (look: string, name: string, size: number, cls = '') =>
  `<img class="pose ${cls}" src="${charUrl(picture(look, name))}" width="${Math.round(size / 0.72)}" height="${size}" alt="" />`

const pips = (left: number) => Array.from({ length: CHANCES }, (_, i) => icon('heart', i < left ? '' : 'spent')).join('')

export const TIPS: Record<string, string> = {
  scout: 'Shoot on sight. It falls in one shot.',
  gunner: 'Hit it before it fires, or duck the burst.',
  sniper: 'Leave the red laser line, then fire back.',
  shield_trooper: 'Two shots break the shield. Three more finish it.',
  heavy: 'Reload first, then use the whole time he is out.',
}

export function show(html: string, background = '') {
  const el = $('#screen')
  // Without a picture of its own, a panel dims the stage behind it.
  el.style.backgroundImage = background ? `linear-gradient(#14182b40, #14182b40), url(assets/art/${background}.webp)` : 'linear-gradient(#14182ba0, #14182ba0)'
  el.innerHTML = html
  el.hidden = !html
  el.querySelector<HTMLElement>('[autofocus]')?.focus({ preventScroll: true })
}

/** `share` is 0 to 1. */
export function loading(share: number) {
  if (!document.querySelector('.loading')) show('<p class="loading">Loading <b></b></p>')
  $('.loading b').textContent = `${Math.floor(share * 100)}%`
}

// Escape also closes the full screen of a game site, so there players are told the other key.
const PAUSE_KEY = PORTAL ? 'P' : 'Esc'
const CONTROLS = {
  keys: [['A D', 'Run'], ['S', 'Duck behind cover'], ['Space', 'Jump and climb'], ['Mouse', 'Aim, hold to fire'], ['R', 'Reload'], ['Q', 'Change gun'], ['E', 'Call Zay or Ibu'], ['B', 'Power bomb'], [PAUSE_KEY, 'Pause']],
  touch: [['Left stick', 'Run, pull down to duck'], ['⬆', 'Jump and climb'], ['Right stick', 'Aim and fire'], ['Bullets', 'Tap to reload'], ['Gun', 'Tap to change gun'], ['Face', 'Call Zay or Ibu'], ['Bomb', 'Clear every bullet'], ['II', 'Pause']],
}
export const how = (done: string) => panel('How to play', `
  <div class="columns how"><video src="how-to-play.mp4" poster="how-to-play.webp" width="600" height="338" autoplay muted loop playsinline controls aria-label="A short clip of the game being played"></video>
    <dl>${CONTROLS[document.body.classList.contains('touch') ? 'touch' : 'keys'].map(([key, does]) => `<dt><kbd>${key}</kbd></dt><dd>${does}</dd>`).join('')}</dl></div>
  <p class="effect">Shoot enemies when they pop out, and duck behind cover when they fire.</p>
  ${btn('howdone', done, 'primary', 'autofocus')}`, 'backgrounds/back_alley', 'wide')

const switches = (p: Profile) => `
  <div class="switches">
    ${(['sound', 'music', 'lights'] as const).map(k => btn(`toggle:${k}`, `${{ sound: 'Sound', music: 'Music', lights: 'Flashing lights' }[k]} <i>${p[k] ? 'On' : 'Off'}</i>`, 'switch', `role="switch" aria-checked="${p[k]}"`)).join('')}
  </div>`

export const home = (p: Profile, saved: boolean) => show(`
  <div class="top">${coins(p)}${btn('settings', '<span aria-hidden="true">⚙</span>', 'round', 'aria-label="Settings"')}</div>
  ${pose('hero', 'idle', 520, 'home-hero')}
  <div class="home">
    <h1><img src="assets/art/ui/logo.webp" alt="Hideout Havoc" /></h1>
    <div class="row">${btn('play', 'Play', 'primary huge', 'autofocus')}${btn('how', 'How to<br />play')}</div>
    <nav>${btn('map', 'Stages')}${btn('shop:guns', 'Shop')}${btn('rewards', 'Rewards')}${btn('author', 'Author')}${PORTAL ? '' : btn('feedback', 'Feedback')}</nav>
    ${saved ? '' : '<p class="note">This browser is blocking storage, so progress will be lost when you close the page.</p>'}
  </div>`, 'backgrounds/back_alley')

const PRIVACY = '<a href="/privacy.html" target="_blank">Privacy policy</a>'
export const settings = (p: Profile) => panel('Settings', `${switches(p)}${PORTAL ? '' : `<p>${PRIVACY}</p>`}${btn('home', 'Done', 'primary', 'autofocus')}`, 'backgrounds/back_alley')

const panel = (title: string, body: string, background = '', cls = '') =>
  show(`<section class="panel ${cls}"><h2>${title}</h2>${body}</section>`, background)

export function rewards(p: Profile, runs: Run[]) {
  panel('Rewards', `${rewardTabs('mine')}
    <div class="columns">
      ${[0, 6].map(from => `<table><caption>Stages ${from + 1} to ${from + 6}</caption>${STAGES.slice(from, from + 6).map((s, i) => `<tr><th>${s.name}</th><td>${stars(p.stars[from + i])}</td><td>${num(p.best[from + i])}</td></tr>`).join('')}</table>`).join('')}
      <table><caption>Top runs</caption>${runs.map((r, i) => `<tr><th>${i + 1}. ${STAGES[r.stage]?.name ?? ''}</th><td>${num(r.score)}</td></tr>`).join('') || '<tr><td>Finish a stage to set your first score.</td></tr>'}</table>
    </div>${btn('home', 'Done', 'primary', 'autofocus')}`, 'backgrounds/back_alley', 'wide')
}

const rewardTabs = (tab: string) => PORTAL ? '' : `<div class="row" role="group" aria-label="Rewards">${[['rewards', 'My rewards', 'mine'], ['players', 'Player awards', 'players']].map(([action, name, id]) => btn(action, name, 'tab', `aria-pressed="${id === tab}"`)).join('')}</div>`

const escape = (s: string) => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)

/** Every player's name, score and awards. `list` is a message when the list could not be loaded. */
export function players(list: Ranked[] | string) {
  const rows = typeof list === 'string' ? '' : list.map((r, i) => `<tr class="${r.you ? 'you' : ''}"><td>${i + 1}</td><th><bdi>${escape(r.name)}</bdi>${r.you ? ' (you)' : ''}</th>
    <td>${AWARDS.filter(a => a.won(r)).map(a => `<img class="icon" src="assets/art/ui/${a.icon}.webp" alt="${a.name}" title="${a.name}" />`).join('')}</td>
    <td>${r.stars.reduce((a, b) => a + b, 0)} ${icon('star')}</td><td>${num(r.score)}</td></tr>`).join('')
  panel('Rewards', `${rewardTabs('players')}
    <div class="columns"><div class="ranking" tabindex="0" role="region" aria-label="Player awards">${rows ? `<table>${rows}</table>` : `<p>${typeof list === 'string' ? list : 'No scores yet. Clear a stage to be the first name here!'}</p>`}</div>
    <ul class="awards">${AWARDS.map(a => `<li>${icon(a.icon)}<span>${a.name}<small>${a.how}</small></span></li>`).join('')}</ul></div>
    ${btn('home', 'Done', 'primary', 'autofocus')}`, 'backgrounds/back_alley', 'wide')
  $('.you')?.scrollIntoView({ block: 'center' })
}

export const register = () => panel('Join the game', `
  <form data-form="register">
    <label>Player name <small>Everyone can see this, so a nickname is best</small><input name="name" required minlength="2" maxlength="20" autocomplete="nickname" /></label>
    <label>Email<input name="email" type="email" required maxlength="254" autocomplete="email" /></label>
    <label>Age<input name="age" type="number" inputmode="numeric" required min="1" max="120" /></label>
    <p class="error" role="alert"></p>
    <p class="note">Your name, email and age are saved on our server and emailed to the developer. Other players see only your name, score and awards. Google Analytics counts visits and games played, without your details. ${PRIVACY}</p>
    <div class="row">${btn('home', 'Back', '', 'type="button"')}<button class="primary">Start playing</button></div>
  </form>`, 'backgrounds/back_alley', 'form')

export const tooYoung = () => panel('Sorry!', `<p>Players must be ${MIN_AGE} or older. Nothing you typed was saved.</p>${btn('home', 'Home', 'primary', 'autofocus')}`, 'backgrounds/back_alley')

export const feedback = () => panel('Feedback', `
  <form data-form="feedback">
    <label>What did you like, and what went wrong?<textarea name="message" rows="5" required minlength="3" maxlength="2000"></textarea></label>
    <p class="error" role="alert"></p>
    <p class="note">This is emailed to the developer with your name and email address, so they can reply.</p>
    <div class="row">${btn('home', 'Back', '', 'type="button"')}<button class="primary">Send</button></div>
  </form>`, 'backgrounds/back_alley', 'form')

export const thanks = () => panel('Thank you!', `<p>Your feedback is on its way to the developer.</p>${btn('home', 'Home', 'primary', 'autofocus')}`, 'backgrounds/back_alley', 'gold')

// Marker centres on the 1920 x 1080 map picture, which fills the width and is cut off at the top on wide phones.
const MAP_SPOTS = [[284, 778], [521, 857], [1160, 580], [527, 620], [310, 376], [1022, 376], [1299, 376], [1134, 1022], [1299, 844], [1530, 857], [1754, 686], [1536, 345]]
const BONUS_SPOTS = [[700, 660], [960, 1000], [1690, 420]]
export const map = (p: Profile) => show(`
  <div class="top">${btn('home', '<span aria-hidden="true">←</span>', 'round', 'aria-label="Back"')}<h2>Select stage</h2>${btn('shop:guns', coins(p, 'span'), 'plain', 'aria-label="Shop"')}</div>
  ${STAGES.map((s, i) => {
    const open = isOpen(p, i)
    const current = open && !p.stars[i]
    const inner = `${open ? (p.stars[i] ? stars(p.stars[i]) : pose('hero', 'cheer', 170)) : icon('lock', 'lock')}<b>${i + 1}</b><span>${s.name}</span>`
    return btn(`stage:${i}`, inner, `spot ${s.id} ${current ? 'current' : ''} ${open ? '' : 'locked'}`,
      `style="left:${(MAP_SPOTS[i][0] / 19.2).toFixed(2)}%;top:calc(100% - ${((1080 - MAP_SPOTS[i][1]) / 19.2).toFixed(2)}cqw)" aria-label="Stage ${i + 1}, ${s.name}${open ? '' : ', locked'}" ${current ? 'autofocus' : ''}`)
  }).join('')}
  ${BONUSES.map((b, i) => bonusOpen(p, i) ? btn(`bonus:${i}`, icon('star'), `bonus-spot ${p.bonus[i] ? '' : 'new'}`, `style="left:${(BONUS_SPOTS[i][0] / 19.2).toFixed(2)}%;top:calc(100% - ${((1080 - BONUS_SPOTS[i][1]) / 19.2).toFixed(2)}cqw)" aria-label="Bonus stage, ${b.name}" title="Bonus: ${b.name}"`) : '').join('')}`, 'ui/map-12')

const UPGRADE_ART: Record<UpgradeId, string> = { max_health: 'vest', reload: 'stopwatch', magazine: 'magazine' }
export function shop(p: Profile, tab: string) {
  const price = (action: string, cost: number) => btn(action, `Buy ${icon('coin')} ${cost}`, 'primary', p.coins < cost ? 'aria-disabled="true"' : '')
  const tabs = [['guns', 'Guns'], ['upgrades', 'Upgrades']].map(([id, name]) => btn(`shop:${id}`, name, 'tab', `aria-pressed="${id === tab}"`)).join('')
  show(`
    <div class="top">${btn('back', '<span aria-hidden="true">←</span>', 'round', 'aria-label="Back"')}<div class="row" role="group" aria-label="Shop">${tabs}</div>${coins(p)}</div>
    <div class="cards ${tab}">${tab === 'guns' ? gunCards(p, price) : upgradeCards(p, price)}</div>`, 'backgrounds/back_alley')
}

type Price = (action: string, cost: number) => string
const gunCards = (p: Profile, price: Price) => GUNS.map(g => {
  const id = g.id as GunId
  const now = gunStats(p, id)
  return `<section class="panel card ${p.gun === id ? 'gold' : ''}"><h3>${g.name}</h3>${icon(`gun-${id}`, 'art')}
    <p>${g.note}</p>
    <p class="effect">${g.pellets > 1 ? `${g.pellets} x ` : ''}${g.damage} damage · ${now.magazine} rounds</p>
    ${p.gun === id ? '<p class="maxed">In use</p>' : p.guns.includes(id) ? btn(`gun:${id}`, 'Use') : price(`gun:${id}`, g.price)}</section>`
}).join('')

function upgradeCards(p: Profile, price: Price) {
  const now = gunStats(p, p.gun)
  const value: Record<UpgradeId, string> = {
    max_health: `Now ${maxHealth(p)} health`, reload: `${now.name}: ${now.reload.toFixed(1)} s`, magazine: `${now.name}: ${now.magazine} rounds`,
  }
  return balance.shop.map(s => {
    const id = s.id as UpgradeId
    const level = p.upgrades[id]
    const cost = upgradePrice(p, id)
    return `<section class="panel card"><h3>${s.name}</h3>${icon(UPGRADE_ART[id], 'art')}
      <p class="effect">${s.effect.replace('-', '−')}</p><p>${value[id]}</p>
      <p class="pips" role="img" aria-label="Level ${level} of ${MAX_LEVEL}">${[1, 2, 3].map(i => `<i class="${i <= level ? 'on' : ''}"></i>`).join('')}</p>
      ${cost === null ? '<p class="maxed">Top level</p>' : price(`buy:${id}`, cost)}</section>`
  }).join('')
}

export const author = () => panel('Author', `
  <img class="portrait" src="assets/art/ui/author.webp" alt="Portrait of Naveed Ahmed" width="250" height="250" />
  <h3>Naveed Ahmed</h3>
  <p class="effect">Developer of Hideout Havoc</p>
  <p>IT Project Manager | PMP® | ITIL® | CSM® | AI Game Development Expert</p>
  <p class="dedication">I dedicate this game to the national heroes of Pakistan. 🇵🇰</p>
  ${btn('home', 'Done', 'primary', 'autofocus')}`, 'backgrounds/back_alley', 'gold')

export function newEnemy(stage: number) {
  const e = introducedIn(stage)!
  panel('New enemy', `
    ${pose(lookFor(e.id as EnemyId, STAGES[stage].id), e.id === 'heavy' ? 'aim' : 'alert', 270)}
    <h3>${e.name}</h3>
    <p class="effect">${e.hp} ${e.hp === 1 ? 'shot' : 'shots'} to defeat · ${num(e.points)} points</p>
    <p>${TIPS[e.id]}</p>
    ${btn(`begin:${stage}`, 'Got it', 'primary', 'autofocus')}`, `backgrounds/${STAGES[stage].id}`, 'gold')
}

export const paused = (p: Profile) => panel('Paused', `
  ${btn('resume', 'Resume', 'primary', 'autofocus')}<div class="row">${btn('how', 'Controls')}${btn('restart', 'Restart')}</div>${switches(p)}${btn('quit', 'Quit')}`)

export function clear(p: Profile, stage: number, r: RunResult, got: { chest: number; stars: number; total: number; companion: boolean }) {
  const last = stage === STAGES.length - 1
  const extra = bonusAfter(stage)
  const isNew = extra >= 0 && !p.bonus[extra]
  panel('Stage clear!', `
    <div class="won">${pose(heroLook(STAGES[stage].id), 'cheer', 300, 'dancer')}
      <div><p class="bigstars">${[1, 2, 3].map(i => `<span class="${i <= got.stars ? 'earned' : ''}">${icon(i <= got.stars ? 'star' : 'star_empty')}</span>`).join('')}</p>
        ${icon('chest_open', 'chest')}<p class="effect">Chest +${got.chest} coins</p></div>
      <dl><dt>Score</dt><dd data-count="${got.total}">0</dd><dt>Health left</dt><dd>${r.health}</dd>
        <dt>Accuracy</dt><dd>${accuracy(r)}%</dd><dt>Best combo</dt><dd>x${r.bestCombo}</dd></dl></div>
    ${got.companion ? `<p class="effect">New power: defeat ${balance.companion.charge_defeats} enemies, then call Zay or Ibu to help</p>` : ''}
    <div class="row">${btn(`begin:${stage}`, 'Replay')}${btn('map', 'Map')}${onward(last, stage, !isNew)}${isNew ? btn(`bonus:${extra}`, `Bonus: ${BONUSES[extra].name}`, 'primary', 'autofocus') : ''}</div>`,
  `backgrounds/${STAGES[stage].id}`, 'wide gold')
  dance(stage)
  countUp(got.total)
}

const onward = (last: boolean, stage: number, main: boolean) =>
  btn(last ? 'victory' : `stage:${stage + 1}`, last ? 'Next' : 'Next stage', main ? 'primary' : '', main ? 'autofocus' : '')

export function bonusDone(i: number, won: number, paid: number) {
  const stage = BONUSES[i].after_stage - 1
  panel(`${BONUSES[i].name} done!`, `
    <div class="won">${pose(heroLook(STAGES[stage].id), 'cheer', 300, 'dancer')}
      <div>${icon('chest_open', 'chest')}<p class="bigcoins">${icon('coin')} <b data-count="${paid}">0</b></p>
      <p class="effect">${paid < won ? `You won ${num(won)}. A replay pays a fifth.` : 'All yours!'}</p></div></div>
    <div class="row">${btn(`bonus:${i}`, 'Replay')}${btn('map', 'Map')}${onward(stage === STAGES.length - 1, stage, true)}</div>`, `backgrounds/${STAGES[stage].id}`, 'wide gold')
  dance(stage)
  countUp(paid)
}

/** The hero on the panel dances in the stage's clothes. */
function dance(stage: number) {
  const dancer = $<HTMLImageElement>('.dancer')
  const steps = danceSteps(heroLook(STAGES[stage].id))
  let step = 0
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const beat = setInterval(() => {
      if (!dancer.isConnected) return clearInterval(beat)
      dancer.src = charUrl(steps[++step % steps.length])
    }, 200)
  }
}

function countUp(total: number) {
  const el = $('#screen [data-count]')
  const t0 = performance.now()
  const tick = (t: number) => {
    const k = Math.min(1, (t - t0) / 1200)
    el.textContent = num(Math.round(total * k))
    if (k < 1 && el.isConnected) if (matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = num(target); return } requestAnimationFrame(tick) requestAnimationFrame(tick)
  }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = num(target); return } requestAnimationFrame(tick) requestAnimationFrame(tick)
}

export function gameOver(p: Profile, stage: number, r: RunResult) {
  const left = p.chances
  panel(left ? 'You went down' : 'Game over', `
    <div class="row">${pose('hero', 'defeated', 170)}
    <dl><dt>Score</dt><dd>${num(r.score)}</dd><dt>Best</dt><dd>${num(p.best[stage])}</dd></dl></div>
    <p class="chances" role="img" aria-label="${left} of ${CHANCES} chances left">${pips(left)}</p>
    ${left ? `<p class="effect">${left} ${left === 1 ? 'chance' : 'chances'} left in this run</p>${btn('continue', 'Continue', 'primary', 'autofocus')}` : '<p class="effect">All three chances are used</p>'}
    <div class="row">${btn('restart', left ? 'New run' : 'Try again', left ? '' : 'primary')}${btn('quit', 'Map')}</div>`)
}

export const victory = (p: Profile) => panel('You win!', `
  ${pose('hero', 'cheer', 220)}
  <p>You captured the enemy HQ. Every hideout is clear.</p>
  <dl><dt>Total score</dt><dd>${num(p.best.reduce((a, b) => a + b, 0))}</dd><dt>Stars</dt><dd>${p.stars.reduce((a, b) => a + b, 0)} of ${3 * STAGES.length}</dd></dl>
  <p class="note">A game by Naveed Ahmed. Art made with Nano Banana, sound and music with ElevenLabs.</p>
  ${btn('home', 'Home', 'primary', 'autofocus')}`, 'backgrounds/enemy_hq', 'gold')

// ---------- in-game readouts and controls ----------

const last: Record<string, string> = {}
const put = (id: string, value: string, apply: (el: HTMLElement) => void) => {
  if (last[id] === value) return
  last[id] = value
  apply($(`#${id}`))
}

export function hud(h: Hud) {
  put('hud', `${h.bonus}`, el => { el.classList.toggle('bonus', !!h.bonus); el.classList.toggle('catch', h.bonus === 'catch'); el.querySelector('.hud-mid small')!.textContent = h.bonus ? 'Coins won' : 'Score' })
  put('h-health', `${h.health}/${h.maxHealth}`, el => {
    el.style.setProperty('--fill', `${(100 * h.health) / h.maxHealth}%`)
    el.classList.toggle('low', h.health <= 30)
    el.querySelector('b')!.textContent = `${h.health}`
    $('#hud').classList.toggle('danger', h.health <= 30)
  })
  put('h-score', num(h.score), el => (el.textContent = num(h.score)))
  put('h-combo', `x${h.combo}`, el => { el.textContent = `x${h.combo}`; el.classList.toggle('hot', h.combo > 1) })
  put('h-coins', num(h.coins), el => (el.textContent = num(h.coins)))
  const ammo = h.reloading ? 'Reload' : `${h.ammo}/${h.magazine}`
  put('h-ammo', ammo + (h.power ? '+' : ''), el => { el.textContent = ammo; el.parentElement!.classList.toggle('power', h.power > 0) })
  put('h-chances', `${h.chances}`, el => { el.innerHTML = pips(h.chances); el.ariaLabel = `${h.chances} chances left` })
  put('h-ally', `${h.ally} ${h.allyHere}`, el => {
    el.hidden = h.ally === null
    el.style.setProperty('--fill', `${360 * (h.allyHere ? 1 : h.ally ?? 0)}deg`)
    if (h.ally === 1 && !el.classList.contains('ready')) message(`${helperNames} ready! ${document.body.classList.contains('touch') ? 'Tap the face' : 'Press E'}`, 3)
    el.classList.toggle('ready', h.ally === 1)
    el.ariaDisabled = `${h.ally !== 1}`
  })
  put('h-bomb', `${h.bombs}`, el => {
    el.querySelector('b')!.textContent = `${h.bombs}`
    el.ariaLabel = `Power bomb, ${h.bombs} left`
    el.ariaDisabled = `${!h.bombs}`
  })
  put('h-boss', h.boss ? `${h.boss.hp}` : '', el => {
    el.hidden = !h.boss
    if (!h.boss) return
    el.querySelector('b')!.textContent = h.boss.name
    el.style.setProperty('--fill', `${(100 * Math.max(0, h.boss.hp)) / h.boss.full}%`)
  })
  put('h-gun', `${h.gun} ${h.guns > 1}`, el => { el.innerHTML = icon(`gun-${h.gun}`, 'gun'); el.hidden = h.guns < 2 })
}

export function message(text: string, seconds = 1.8) {
  const el = $('#h-message')
  el.textContent = text
  el.getAnimations().forEach(a => a.cancel())
  el.animate([{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], { duration: seconds * 1000, fill: 'forwards' })
}
export function say(b: Bubble | null) {
  const el = $('#h-say')
  el.hidden = !b
  if (!b) return
  const wide = $('#frame').offsetWidth
  const left = Math.max(30, Math.min(wide - 490, b.x - 230))
  el.className = b.who
  el.style.left = `${left}px`
  el.style.bottom = `${720 - b.y + 26}px`
  el.style.setProperty('--tail', `${Math.max(40, Math.min(420, b.x - left))}px`)
  el.querySelector('b')!.textContent = b.name
  el.querySelector('span')!.textContent = b.text
}
export const go = (on: boolean) => ($('#h-go').hidden = !on)
export const hurt = () => $('#h-hurt').animate([{ opacity: 0.9 }, { opacity: 0 }], 350)

export function buildHud(onPause: () => void) {
  const el = $('#hud')
  el.innerHTML = `
    <div id="h-hurt"></div>
    <div class="hud-left"><div id="h-health" role="meter" aria-label="Health">${icon('heart')}<span><b></b></span></div>
      <div class="chip">${icon('coin')}<b id="h-coins"></b></div><p id="h-chances" class="chances" role="img"></p></div>
    <div class="hud-mid"><small>Score</small><b id="h-score"></b><span id="h-combo"></span></div>
    <div class="hud-right"><button id="h-pause" data-key="${PAUSE_KEY}" aria-label="Pause">II</button><button id="h-reload" data-key="R" class="chip" aria-label="Reload"><b id="h-ammo"></b>${icon('bullet')}</button><button id="h-gun" data-key="Q" class="chip" aria-label="Next gun"></button></div>
    <div id="h-boss" hidden><b></b><i></i></div>
    <p id="h-say" role="status" hidden><b></b><span></span><small>Tap to go on</small></p>
    <p id="h-message" role="status"></p><p id="h-go" hidden>Go <span>➜</span></p>
    <div id="move" class="stick"><i></i></div><div id="aim" class="stick"><i></i></div><button id="jump" class="stick" aria-label="Jump">⬆</button>
    <button id="h-ally" data-key="E" hidden></button>
    <button id="h-bomb" data-key="B">${icon('power_bomb')}<b></b></button>`

  $('#h-pause').onclick = onPause
  $('#h-reload').onpointerdown = () => (input.reload = true)
  $('#h-gun').onpointerdown = () => (input.swap = true)
  $('#h-ally').onpointerdown = () => (input.ally = true)
  $('#h-bomb').onpointerdown = () => (input.bomb = true)
  $('#jump').onpointerdown = () => (input.jump = true)
  stick($('#move'), (x, y) => { input.duck = y > 0.55 && y > Math.abs(x); input.move = Math.abs(x) > 0.25 ? Math.max(-1, Math.min(1, x * 1.4)) : 0 })
  stick($('#aim'), (x, y, held) => { input.fire = held; input.angle = Math.hypot(x, y) > 0.25 ? Math.atan2(y, x) : held ? input.angle : null })
  mouseAndKeys(onPause)
}

/** Puts the face of whoever helps in this stage on the button that calls them. */
let helperNames = ''
export function helper(stage: number) {
  const names = [...new Set(helpersIn(stage).map(s => (s.startsWith('ibu') ? 'Ibu' : 'Zay')))]
  const el = $('#h-ally')
  helperNames = `${names.join(' and ')} ${names.length > 1 ? 'are' : 'is'}`
  el.innerHTML = names.map(n => icon(n === 'Ibu' ? 'ibu' : 'companion')).join('')
  el.classList.remove('ready')
  el.ariaLabel = `Call ${names.join(' and ')}`
}

/** One button over every screen, during play as well. */
export function muteButton(p: Profile) {
  const el = $('#mute')
  el.hidden = false
  el.ariaPressed = `${p.muted}`
  el.title = `${p.muted ? 'Unmute' : 'Mute'} (M)`
}

function stick(el: HTMLElement, on: (x: number, y: number, held: boolean) => void) {
  const knob = el.querySelector('i')!
  let id: number | null = null
  const move = (e: PointerEvent) => {
    if (e.pointerId !== id) return
    const r = el.getBoundingClientRect()
    let x = (e.clientX - r.x - r.width / 2) / (r.width / 2)
    let y = (e.clientY - r.y - r.height / 2) / (r.height / 2)
    const far = Math.max(1, Math.hypot(x, y))
    x /= far; y /= far
    knob.style.transform = `translate(${x * 60}px, ${y * 60}px)`
    on(x, y, true)
  }
  const end = (e: PointerEvent) => {
    if (e.pointerId !== id) return
    id = null
    knob.style.transform = ''
    on(0, 0, false)
  }
  el.addEventListener('pointerdown', e => {
    if (id !== null) return
    id = e.pointerId
    el.setPointerCapture(id)
    move(e)
  })
  el.addEventListener('pointermove', move)
  el.addEventListener('pointerup', end)
  el.addEventListener('pointercancel', end)
  el.addEventListener('lostpointercapture', end)
}

function mouseAndKeys(onPause: () => void) {
  const frame = $('#frame')
  const held = new Set<string>()
  const playing = () => $('#screen').hidden && !$('#hud').hidden
  const keys = () => {
    const on = (...k: string[]) => k.some(x => held.has(x))
    input.move = +on('KeyD', 'ArrowRight') - +on('KeyA', 'ArrowLeft')
    input.duck = on('KeyS', 'ArrowDown')
  }
  addEventListener('keydown', e => {
    if (!playing()) return
    if (e.code === 'Escape' || e.code === 'KeyP') return onPause()
    if (['Space', 'KeyW', 'ArrowUp'].includes(e.code) && !e.repeat) input.jump = true
    if (['Space', 'Enter'].includes(e.code) && !e.repeat) input.next = true
    if (e.code === 'KeyR') input.reload = true
    if (e.code === 'KeyE') input.ally = true
    if (e.code === 'KeyB' && !e.repeat) input.bomb = true
    if (e.code === 'KeyQ' && !e.repeat) input.swap = true
    if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault()
    held.add(e.code)
    keys()
  })
  addEventListener('keyup', e => { if (held.delete(e.code)) keys() })
  addEventListener('blur', () => { held.clear(); keys(); input.fire = false })

  const aim = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') {
      input.pointer = null
      document.body.classList.add('touch')
      return false
    }
    const r = frame.getBoundingClientRect()
    const k = 720 / r.height
    input.pointer = { x: (e.clientX - r.x) * k, y: (e.clientY - r.y) * k }
    return true
  }
  frame.addEventListener('pointermove', aim)
  frame.addEventListener('pointerdown', e => {
    if (!(e.target as HTMLElement).closest('button')) input.next = true
    if (aim(e) && playing() && !(e.target as HTMLElement).closest('button, .stick')) input.fire = true
  })
  addEventListener('pointerup', e => { if (e.pointerType === 'mouse') input.fire = false })
}
