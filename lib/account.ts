import 'server-only'
import {cookies} from 'next/headers'
import {createHash,randomBytes} from 'node:crypto'
import {db} from './db'

const cookieName='unfold_session'
const digest=(token:string)=>createHash('sha256').update(token).digest('hex')
export async function currentUser() {
  const token=(await cookies()).get(cookieName)?.value
  if (!token) return null
  return db().prepare('SELECT u.id,u.email,u.name FROM users u JOIN logins l ON l.user_id=u.id WHERE token=? AND expires>?').get(digest(token),Date.now()) as {id:string,email:string,name:string}|undefined
}
export async function startSession(user:string, req:Request) {
  const jar=await cookies(), token=randomBytes(32).toString('hex'), seconds=30*86400
  db().prepare('DELETE FROM logins WHERE expires<=?').run(Date.now())
  db().prepare('INSERT INTO logins VALUES (?,?,?)').run(digest(token),user,Date.now()+seconds*1000)
  jar.set(cookieName,token,{httpOnly:true,sameSite:'lax',secure:new URL(req.url).protocol==='https:',path:'/',maxAge:seconds})
}
export async function logout() {
  const jar=await cookies(), token=jar.get(cookieName)?.value
  if(token) db().prepare('DELETE FROM logins WHERE token=?').run(digest(token))
  jar.delete(cookieName)
}
