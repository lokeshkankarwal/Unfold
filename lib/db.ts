import 'server-only'
import {DatabaseSync} from 'node:sqlite'
import {mkdirSync} from 'node:fs'
import {join} from 'node:path'

let connection: DatabaseSync | undefined
export function db() {
  if (connection) return connection
  const dir = process.env.UNFOLD_DATA_DIR || join(process.cwd(), '.unfold')
  mkdirSync(dir, {recursive:true, mode:0o700})
  const database = new DatabaseSync(join(dir, 'unfold.sqlite'))
  database.exec(`
    PRAGMA busy_timeout=5000;
    PRAGMA journal_mode=WAL;
    PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS logins(token TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), created_at TEXT NOT NULL, payload TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS session_owner ON sessions(user_id,created_at);
    CREATE TABLE IF NOT EXISTS chat_messages(id INTEGER PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), contact TEXT NOT NULL, role TEXT NOT NULL, content TEXT NOT NULL, created_at TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS chat_owner ON chat_messages(user_id,contact,id);
    CREATE TABLE IF NOT EXISTS usage(id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), started INTEGER NOT NULL, cost INTEGER NOT NULL, pending INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS usage_owner ON usage(user_id,started);
  `)
  connection = database
  return database
}

export function reserve(id:string, user:string, amount:number) {
  const conn = db(), now = Date.now()
  conn.exec('BEGIN IMMEDIATE')
  try {
    let result = 'ok'
    const counts = conn.prepare('SELECT count(*) AS day, count(CASE WHEN started>? THEN 1 END) AS minute, count(CASE WHEN pending=1 AND started>? THEN 1 END) AS busy FROM usage WHERE user_id=? AND started>?').get(now-60000,now-60000,user,now-86400000)!
    if (conn.prepare('SELECT 1 FROM usage WHERE id=?').get(id)) result='duplicate'
    else if (Number(counts.busy)) result='busy'
    else if (Number(counts.day)>=50 || Number(counts.minute)>=6) result='rate_limit'
    else if (Number(conn.prepare('SELECT coalesce(sum(cost),0) AS cost FROM usage').get()!.cost)+amount>1_000_000_000) result='budget_reached'
    else conn.prepare('INSERT INTO usage VALUES (?,?,?,?,1)').run(id,user,now,amount)
    conn.exec('COMMIT')
    return result
  } catch (error) {
    conn.exec('ROLLBACK')
    throw error
  }
}

export function settle(id:string, cost:number|null) {
  db().prepare('UPDATE usage SET cost=coalesce(?,cost), pending=0 WHERE id=? AND pending=1').run(cost,id)
}
