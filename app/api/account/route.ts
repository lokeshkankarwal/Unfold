import {randomBytes,randomUUID,scrypt,timingSafeEqual} from 'node:crypto'
import {promisify} from 'node:util'
import {z} from 'zod'
import {allowedOrigin} from '@/lib/security'
import {currentUser,logout,startSession} from '@/lib/account'
import {db} from '@/lib/db'

const derive=promisify(scrypt)
const fields=z.object({action:z.enum(['signup','signin']),name:z.string().trim().max(80).optional(),email:z.email().max(254).transform(x=>x.toLowerCase()),password:z.string().min(8).max(128)})
const error=(message:string,status:number)=>Response.json({error:message},{status})
export async function GET(){return Response.json({user:await currentUser()??null},{headers:{'Cache-Control':'no-store'}})}
export async function POST(req:Request){
  if(!allowedOrigin(req)) return error('Invalid origin.',403)
  const parsed=fields.safeParse(await req.json().catch(()=>null))
  if(!parsed.success) return error('Enter a valid email and a password of 8–128 characters.',400)
  const {action,email,password,name}=parsed.data
  let id:string
  if(action==='signup'){
    if(!name) return error('Enter your name.',400)
    id=randomUUID()
    const salt=randomBytes(16).toString('hex'), hash=await derive(password,salt,64) as Buffer
    const result=db().prepare('INSERT INTO users(id,email,name,salt,hash) VALUES(?,?,?,?,?) ON CONFLICT(email) DO NOTHING').run(id,email,name,salt,hash.toString('hex'))
    if(!result.changes) return error('This email already has an account. Sign in instead.',409)
  }else{
    const row=db().prepare('SELECT id,salt,hash FROM users WHERE email=?').get(email)
    const hash=await derive(password,String(row?.salt??'unknown-account'),64) as Buffer
    if(!row||!timingSafeEqual(hash,Buffer.from(String(row.hash),'hex'))) return error('Check your email and password.',401)
    id=String(row.id)
  }
  await startSession(id,req)
  return Response.json({user:db().prepare('SELECT name,email FROM users WHERE id=?').get(id)})
}
export async function DELETE(req:Request){
  if(!allowedOrigin(req)) return error('Invalid origin.',403)
  await logout()
  return Response.json({ok:true})
}
