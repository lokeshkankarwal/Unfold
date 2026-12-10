import 'server-only'
import {cookies} from 'next/headers'
import {createHash,randomBytes} from 'node:crypto'
import {db} from './db'

const cookieName='unfold_session'
const digest=(token:string)=>createHash('sha256').update(token).digest('hex')
export async function currentUser() {
  const token=(await cookies()).get(cookieName)?.value
  if (!token) return null
  const {logins,users}=await db()
  const login=await logins.findOne({_id:digest(token),expires:{$gt:new Date()}})
  const user=login&&await users.findOne({_id:login.user_id})
  return user?{id:user._id,email:user.email,name:user.name}:null
}
export async function startSession(user:string, req:Request) {
  const jar=await cookies(), token=randomBytes(32).toString('hex'), seconds=30*86400
  await (await db()).logins.insertOne({_id:digest(token),user_id:user,expires:new Date(Date.now()+seconds*1000)})
  jar.set(cookieName,token,{httpOnly:true,sameSite:'lax',secure: Boolean(process.env.RENDER_EXTERNAL_URL) || new URL(req.url).protocol==='https:',path:'/',maxAge:seconds})
}
export async function logout() {
  const jar=await cookies(), token=jar.get(cookieName)?.value
  if(token) await (await db()).logins.deleteOne({_id:digest(token)})
  jar.delete(cookieName)
}
