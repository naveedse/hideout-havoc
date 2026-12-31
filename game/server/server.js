// The small online part: registration, the players' awards list and feedback.
// Everything is kept in one SQLite file. Emails wait in `outbox` until the mail server takes them.
import { createHash, randomBytes } from 'node:crypto'
import { createServer } from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import { pathToFileURL } from 'node:url'

export const MIN_AGE = 13 // The same number is in src/online.ts.
const STAGES = 12, BONUSES = 3, MAX_BODY = 8192

export function openDb(file) {
  const db = new DatabaseSync(file)
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS players (
      id INTEGER PRIMARY KEY, token TEXT NOT NULL UNIQUE, name TEXT NOT NULL, email TEXT NOT NULL, age INTEGER NOT NULL,
      stars TEXT NOT NULL DEFAULT '[]', best TEXT NOT NULL DEFAULT '[]', bonus TEXT NOT NULL DEFAULT '[]',
      score INTEGER NOT NULL DEFAULT 0, at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
    CREATE INDEX IF NOT EXISTS players_score ON players (score DESC);
    CREATE TABLE IF NOT EXISTS outbox (id INTEGER PRIMARY KEY, subject TEXT NOT NULL, body TEXT NOT NULL, reply_to TEXT NOT NULL);`)
  return db
}

class Refused extends Error {
  constructor(status, message) { super(message); this.status = status }
}

const hash = token => createHash('sha256').update(token).digest('hex')

export function readRegistration({ name, email, age }) {
  name = typeof name === 'string' ? name.normalize('NFC').trim().replace(/\s+/g, ' ') : ''
  email = typeof email === 'string' ? email.trim() : ''
  if (!/^[\p{L}\p{M}\p{N} ._'-]{2,20}$/u.test(name) || !/\p{L}/u.test(name)) throw new Refused(400, 'Use 2 to 20 letters or numbers for your name.')
  if (email.length > 254 || !/^[^\s@<>(),;:"\\]+@[^\s@<>(),;:"\\]+\.[^\s@<>(),;:"\\]+$/.test(email)) throw new Refused(400, 'Please check your email address.')
  if (!Number.isInteger(age) || age < 1 || age > 120) throw new Refused(400, 'Please check your age.')
  if (age < MIN_AGE) throw new Refused(403, `Sorry, players must be ${MIN_AGE} or older.`)
  return { name, email, age }
}

/** Keeps the better of the saved and the new number for each stage. */
const merge = (saved, sent, length, max) => {
  const old = JSON.parse(saved)
  return Array.from({ length }, (_, i) => Math.max(old[i] ?? 0, Number.isInteger(sent?.[i]) ? Math.min(max, Math.max(0, sent[i])) : 0))
}

export function makeApp(db, onMail = () => {}) {
  const add = db.prepare('INSERT INTO players (token, name, email, age) VALUES (?, ?, ?, ?)')
  const find = db.prepare('SELECT * FROM players WHERE token = ?')
  const update = db.prepare('UPDATE players SET stars = ?, best = ?, bonus = ?, score = ? WHERE id = ?')
  // shortcut: the list stops at 100 players, add pages when more than that have a score.
  const top = db.prepare('SELECT id, name, stars, bonus, score FROM players WHERE score > 0 ORDER BY score DESC, id LIMIT 100')
  const queue = db.prepare('INSERT INTO outbox (subject, body, reply_to) VALUES (?, ?, ?)')

  // Whole schools and phone networks share one address, so the limits are loose.
  const LIMITS = { register: 30, feedback: 10 }
  let used = new Map(), hour = 0
  const limit = (what, ip) => {
    const now = Math.floor(Date.now() / 3600e3)
    if (now !== hour) { used = new Map(); hour = now }
    const n = (used.get(what + ip) ?? 0) + 1
    used.set(what + ip, n)
    if (n > LIMITS[what]) throw new Refused(429, 'Too many tries. Please wait an hour.')
  }

  const player = req => {
    const p = find.get(hash((req.headers.authorization ?? '').replace('Bearer ', '')))
    if (!p) throw new Refused(401, 'Please register again.')
    return p
  }

  const routes = {
    'POST /api/register': (req, body, ip) => {
      const { name, email, age } = readRegistration(body)
      limit('register', ip)
      const token = randomBytes(32).toString('hex')
      add.run(hash(token), name, email, age)
      queue.run('Hideout Havoc: new player', `Name: ${name}\nEmail: ${email}\nAge: ${age}\n`, email)
      onMail()
      return { name, token }
    },
    // shortcut: scores come from the player's own browser and can be faked, replay them on the server if prizes ever depend on them.
    'POST /api/progress': (req, body) => {
      const p = player(req)
      const stars = merge(p.stars, body.stars, STAGES, 3)
      const best = merge(p.best, body.best, STAGES, 100_000)
      const bonus = merge(p.bonus, body.bonus, BONUSES, 10_000)
      update.run(JSON.stringify(stars), JSON.stringify(best), JSON.stringify(bonus), best.reduce((a, b) => a + b, 0), p.id)
      return {}
    },
    'GET /api/awards': req => {
      const me = req.headers.authorization ? find.get(hash(req.headers.authorization.replace('Bearer ', '')))?.id : undefined
      return top.all().map(p => ({ name: p.name, score: p.score, stars: JSON.parse(p.stars), bonus: JSON.parse(p.bonus), you: p.id === me }))
    },
    'POST /api/feedback': (req, body, ip) => {
      const p = player(req)
      const text = typeof body.message === 'string' ? body.message.trim() : ''
      if (text.length < 3 || text.length > 2000) throw new Refused(400, 'Please write between 3 and 2,000 characters.')
      limit('feedback', ip)
      queue.run('HideOut-Havoc Feedback', `${text}\n\nFrom ${p.name}, ${p.email}\n`, p.email)
      onMail()
      return {}
    },
  }

  return createServer(async (req, res) => {
    const send = (status, value) => {
      res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' })
      res.end(JSON.stringify(value))
    }
    try {
      const route = routes[`${req.method} ${req.url.split('?')[0]}`]
      if (!route) throw new Refused(404, 'Not found')
      let raw = ''
      req.setEncoding('utf8')
      for await (const part of req) if ((raw += part).length > MAX_BODY) throw new Refused(413, 'Too long')
      let body = {}
      if (raw) try { body = JSON.parse(raw) } catch { throw new Refused(400, 'Not readable') }
      send(200, route(req, body ?? {}, req.headers['x-real-ip'] ?? req.socket.remoteAddress))
    } catch (e) {
      if (!(e instanceof Refused)) console.error(e)
      send(e.status ?? 500, { error: e instanceof Refused ? e.message : 'Something went wrong. Please try again.' })
    }
  })
}

/** Sends the waiting emails, oldest first. One that fails stays and is tried again later. */
export function makeMailer(db, transport, from, to) {
  let busy = false
  return async () => {
    if (busy) return
    busy = true
    try {
      for (let m; (m = db.prepare('SELECT * FROM outbox ORDER BY id LIMIT 1').get());) {
        await transport.sendMail({ from, to, replyTo: m.reply_to, subject: m.subject, text: m.body })
        db.prepare('DELETE FROM outbox WHERE id = ?').run(m.id)
      }
    } catch (e) {
      console.error('Email not sent, will try again:', e.message)
    } finally { busy = false }
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { PORT = '8787', DB_FILE = 'players.db', SMTP_HOST, SMTP_PORT = '465', SMTP_USER, SMTP_PASS, MAIL_TO } = process.env
  const db = openDb(DB_FILE)
  let flush = () => {}
  if (SMTP_HOST && SMTP_PASS && MAIL_TO) {
    const { createTransport } = await import('nodemailer')
    flush = makeMailer(db, createTransport({ host: SMTP_HOST, port: +SMTP_PORT, secure: true, auth: { user: SMTP_USER, pass: SMTP_PASS } }), `Hideout Havoc <${SMTP_USER}>`, MAIL_TO)
    flush()
    setInterval(flush, 600e3)
  } else console.error('Email is not set up: messages wait in the outbox.')
  makeApp(db, () => flush()).listen(+PORT, '127.0.0.1', () => console.log(`Listening on ${PORT}`))
}
