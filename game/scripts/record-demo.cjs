// Records public/how-to-play.mp4 from the real game. Needs the dev server on port 5199, playwright-core and its headless browser.
// node record-demo.cjs, then: ffmpeg -framerate 30 -i f/%04d.jpg -vf scale=854:-2 -c:v libx264 -crf 27 -pix_fmt yuv420p -movflags +faststart how-to-play.mp4
const { chromium } = require('playwright-core'), fs = require('fs'), os = require('os')
;(async () => {
  const b = await chromium.launch({ executablePath: os.homedir() + '/Library/Caches/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-mac-arm64/chrome-headless-shell', args: ['--use-angle=metal', '--enable-gpu', '--mute-audio'] })
  const page = await b.newPage({ viewport: { width: 1280, height: 720 } })
  page.on('pageerror', e => console.log('ERR', e.message))
  await page.goto('http://localhost:5199/')
  await page.waitForSelector('[data-action=play]', { timeout: 60000 })
  await page.addStyleTag({ content: `[data-key]::before,#mute,#h-message,#h-go,#h-pause,#h-chances{display:none!important} #hud.danger::before{display:none}
    #cap{position:absolute;inset:auto 0 14px 0!important;text-align:center;font-size:54px;-webkit-text-stroke:10px #14182b;paint-order:stroke fill;color:#ffd23f}` })
  await page.evaluate(async stage => {
    const { game, actions, profile } = hh, p = profile()
    p.sound = p.music = false; p.taught = true; p.stars.fill(2); p.guns = ['blaster']; p.coins = 0
    actions.begin(`${stage}`)
    const s = (window.s = game.scene.getScene('play'))
    while (!game.scene.isActive('play') || !s.heroImg?.active) await new Promise(r => setTimeout(r, 30))
    game.loop.stop()
    const cap = document.createElement('p'); cap.id = 'cap'; document.querySelector('#frame').append(cap)
    s.hero.x = 90
    window.t = 0; window.clock = performance.now(); window.mark = {}
  }, +(process.argv[2] ?? 0))
  fs.rmSync('f', { recursive: true, force: true }); fs.mkdirSync('f')
  const log = []
  for (let i = 0; i < 30 * 22; i++) {
    const c = await page.evaluate(async () => {
      const { input, game } = hh, s = window.s, h = s.hero, m = window.mark
      const DT = 1 / 30
      window.t += DT
      Object.assign(input, { move: 0, duck: false, fire: false, next: true })
      const up = s.enemies.find(e => e.up && e.state === 'exposed'), incoming = s.bullets.some(b => !b.hero && Math.abs(b.x - h.x) < 420)
      const at = (x, y) => { input.angle = Math.atan2(y - (h.y - 80), x - h.x); input.fire = true }
      const shoot = e => at(e.hurtbox().centerX, e.hurtbox().centerY)
      const goTo = x => { if (Math.abs(h.x - x) < 12) return true; input.move = Math.sign(x - h.x); return false }
      const steps = [
        ['Run', () => goTo(335)],
        ['Duck behind cover', dt => { input.duck = true; m.fired ||= s.bullets.some(b => !b.hero); return (m.fired && !s.bullets.length && dt > 1.5) || dt > 5 }],
        ['Shoot when they pop out', dt => { if (incoming) input.duck = true; else if (up) shoot(up); m.k ??= s.enemies.filter(e => e.state === 'dead').length; return s.enemies.filter(e => e.state === 'dead').length - m.k >= 2 || dt > 8 }],
        ['Shoot drums for health, power and guns', dt => { const d = s.drums.find(d => !d.broken && d.x < s.W); if (d) at(d.x, d.base - 38); else return dt > 1.6; return dt > 4 }],
        ['Pick them up', dt => { const l = s.pickups.filter(p => p.base > 600)[0]; if (incoming) { input.jump = true } if (l) goTo(l.x); return !l || dt > 5 }],
        ['Jump and climb', dt => { if (!m.down) { if (goTo(250) && h.grounded && h.y > 600) m.down = 1; return dt > 5 } if (h.y < 560 && h.grounded) return (m.top ??= t) && t - m.top > 0.8; if (goTo(400) && h.grounded) input.jump = true; return dt > 5 }],
        ['Power bomb: clears every bullet', dt => {
          if (!m.volley && up) { m.volley = t; m.e = up; h.safe = 2 }
          if (m.volley && t - m.volley < 0.5 && m.e.up && Math.floor((t - m.volley) * 30) % 6 === 0) s.enemyFire(m.e)
          if (m.volley && t - m.volley > 0.6 && !m.boom) { input.bomb = true; m.boom = t }
          return (m.boom && t - m.boom > 1.3) || dt > 7 }],
        ['Call Zay or Ibu for help', dt => { if (!m.called) { s.charge = 6; m.called = 1 } else if (dt > 0.6 && m.called === 1) { input.ally = true; m.called = 2 } if (incoming) input.duck = true; return dt > 4 }],
      ]
      m.i ??= 0; m.since ??= 0
      if (m.i >= steps.length) return null
      const [name, run] = steps[m.i]
      document.querySelector('#cap').textContent = name
      if (run(t - m.since)) { m.i++; m.since = t }
      await new Promise(r => requestAnimationFrame(r))
      window.clock += DT * 1000
      game.step(window.clock, DT * 1000)
      return `${name} hp${h.health} y${Math.round(h.y)} e${s.enemies.map(e => e.state[0]).join('')} b${s.bullets.length} ${s.phase}`
    })
    if (c === null) break
    if (i % 15 === 0) log.push(`${(i / 30).toFixed(1)} ${c}`)
    await page.screenshot({ path: `f/${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 92 })
  }
  console.log(log.join('\n'))
  await b.close()
})()
