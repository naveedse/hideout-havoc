// Plays stages by itself, much faster than real time, to check balance and that every stage can be finished.
// In the dev server's browser console: (await import('/scripts/playtest.js')).playtest({ react: 0.35, dodge: 0.6 })
// react: seconds before it answers a pop-up. dodge: share of bullets it tries to avoid. aim: miss angle in radians.
export async function playtest({ stages = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], tries = 20, react = 0.35, dodge = 0.6, aim = 0.06, upgrades = 0, gun = 'blaster', ally = true } = {}) {
  const { game, actions, input, profile } = window.hh
  const p = profile()
  const keep = structuredClone(p)
  const table = []
  p.sound = p.music = false
  for (const stage of stages) {
    const row = { stage: stage + 1, wins: 0, stars: 0, seconds: 0, health: 0, accuracy: 0, score: 0, lostInZone: [0, 0, 0], lostToBoss: 0, stuck: 0, broken: 0, calls: 0, bombs: 0 }
    for (let n = 0; n < tries; n++) {
      Object.assign(p, { coins: 0, stars: Array(12).fill(1), guns: ['blaster', gun], gun })
      for (const k in p.upgrades) p.upgrades[k] = upgrades
      actions.begin(`${stage}`)
      const s = game.scene.getScene('play')
      while (!game.scene.isActive('play') || !s.heroImg?.active || s.d.stage !== stage) await new Promise(r => setTimeout(r, 10))
      let end = null
      s.d.hooks = { hud() {}, message() {}, say() {}, go() {}, hurt() {}, zoneCleared() {}, down: r => (end = ['down', r]), clear: r => (end = ['clear', r]) }
      const seen = new Map(), plan = new Map()
      let t = 0
      for (; !end && t < 400; t += 1 / 60) {
        const h = s.hero
        input.pointer = null
        input.fire = input.duck = input.jump = false
        input.move = 0
        input.next = true
        const loot = s.pickups.filter(p => p.x > s.camX && p.x < s.camX + s.W)
        const reach = p => {
          input.move = Math.abs(p.x - h.x) < 40 ? 0 : Math.sign(p.x - h.x)
          if (!input.move && p.base < h.y - 50) input.jump = true
        }
        // Loot on a walkway waits until the zone is clear.
        if (s.phase === 'go') loot[0] ? reach(loot[0]) : (input.move = 1)
        else {
          const pick = loot.find(p => p.base > 600)
          if (h.x < 120) input.move = 0.5
          // Keep a distance, as people do.
          if (h.x - s.camX > 460 && !s.enemies.some(e => e.lock)) input.move = -1
          const calm = !s.enemies.some(e => e.state === 'exposed') && !s.bullets.some(b => !b.hero)
          if (pick && s.enemies.every(e => e.state !== 'exposed') && Math.abs(pick.x - h.x) < 900) {
            reach(pick)
          }
          if (ally && s.charge >= 6 && !s.helpers.length) { input.ally = true; row.calls++ }
          if (s.bombs && s.bullets.filter(b => !b.hero).length + s.hazards.length >= 4) { input.bomb = true; row.bombs++ }
          let target = null
          for (const e of s.enemies) {
            if (!e.up || e.state !== 'exposed') { seen.delete(e); continue }
            seen.set(e, (seen.get(e) ?? 0) + 1 / 60)
            if (seen.get(e) > react && (!target || e.hp < target.hp)) target = e
          }
          if (target) {
            const b = target.hurtbox()
            input.angle = Math.atan2(b.centerY - (h.y - 80), b.centerX - h.x) + (Math.random() - 0.5) * 2 * aim
            input.fire = true
          } else {
            const drum = s.drums.find(d => !d.broken && d.x > s.camX && d.x < s.camX + s.W)
            if (drum && !(s.reload > 0) && calm) { input.angle = Math.atan2(drum.base - 38 - (h.y - 80), drum.x - h.x); input.fire = true }
            else if (s.ammo[s.gunId] < s.stats.magazine / 2) input.reload = true
          }
          for (const b of s.bullets) {
            if (b.hero) continue
            if (!plan.has(b)) plan.set(b, Math.random() < dodge)
            const eta = (h.x - b.x) / b.vx
            if (plan.get(b) && eta > 0 && eta < 0.28) {
              const at = h.y - (b.y + b.vy * eta)
              if (at > 66) input.duck = true
              else if (at > -20) input.jump = true
            }
          }
          for (const z of s.hazards) {
            if (!plan.has(z)) plan.set(z, Math.random() < dodge)
            if (!plan.get(z)) continue
            const eta = (h.x - z.x) / z.vx
            if (z.mark) { if (Math.abs(z.mark.x - h.x) < 110) input.move = z.mark.x > h.x && h.x > s.camX + 130 ? -1 : 1 }
            else if (eta > 0 && eta < 0.3) input.jump = true
          }
          if (s.boss?.act === 'charge') {
            const eta = (h.x - s.boss.x) / (s.boss.way * 760)
            if (!plan.has(s.boss.turn * s.boss.way)) plan.set(s.boss.turn * s.boss.way, Math.random() < dodge)
            if (plan.get(s.boss.turn * s.boss.way) && eta > 0 && eta < 0.28) input.jump = true
          }
          for (const e of s.enemies) if (e.dive && Math.random() < dodge && Math.abs(e.x - h.x) < 130) input.duck = true
          for (const e of s.enemies) if (e.lock && Math.random() < dodge) input.move = h.x > 400 ? -1 : 1
        }
        s.step(1 / 60)
      }
      row.broken += [...s.hideouts, ...s.covers].filter(b => b.broken).length / tries
      if (!end) { row.stuck++; continue }
      const [how, r] = end
      row.seconds += t / tries
      if (how === 'down') { s.boss ? row.lostToBoss++ : row.lostInZone[s.zone]++; continue }
      const acc = r.hits / r.shots
      row.wins++; row.health += r.health; row.accuracy += acc; row.score += r.score
      row.stars += r.health < 50 ? 1 : acc >= 0.7 ? 3 : 2
    }
    for (const k of ['stars', 'health', 'accuracy', 'score']) row[k] = +(row[k] / (row.wins || 1)).toFixed(2)
    row.seconds = Math.round(row.seconds)
    table.push(row)
  }
  Object.assign(p, keep)
  actions.home()
  return (window.playtestResult = table)
}

/** Plays the bonus stages and gives the coins won in each, to set what they pay. */
export async function playBonus({ tries = 5, react = 0.35, aim = 0.06 } = {}) {
  const { game, actions, input, profile } = window.hh
  const p = profile(), keep = structuredClone(p), out = []
  Object.assign(p, { sound: false, music: false, stars: Array(12).fill(1), guns: ['blaster'], gun: 'blaster' })
  for (let i = 0; i < 3; i++) for (let n = 0; n < tries; n++) {
    actions.bonus(`${i}`)
    const s = game.scene.getScene('bonus')
    while (!game.scene.isActive('bonus') || !s.heroImg?.active) await new Promise(r => setTimeout(r, 10))
    let won = null
    s.d.hooks = { ...s.d.hooks, hud() {}, message() {}, clear: r => (won = r.score) }
    const seen = new Map()
    let t = 0
    for (; won === null && t < 90; t += 1 / 60) {
      const h = s.hero
      Object.assign(input, { fire: false, jump: false, duck: false, move: 0, pointer: null })
      if (i === 1) {
        const near = s.enemies.filter(e => e.y > 60).sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0]
        if (near) { input.move = Math.abs(near.x - h.x) < 20 ? 0 : Math.sign(near.x - h.x); if (near.y < h.y - 130 && Math.abs(near.x - h.x) < 90 && Math.random() < 0.1) input.jump = true }
      } else {
        for (const e of s.enemies) if (e.up) seen.set(e, (seen.get(e) ?? 0) + 1 / 60)
        const e = s.enemies.find(e => e.up && e.kind !== 'target_clown' && seen.get(e) > react)
        if (e) { input.angle = Math.atan2(e.y - (h.y - 80), e.x - h.x) + (Math.random() - 0.5) * 2 * aim; input.fire = true }
      }
      s.step(1 / 60)
    }
    out.push([i, won])
  }
  Object.assign(p, keep)
  actions.home()
  return out
}
