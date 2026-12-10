import {MongoServerError} from 'mongodb'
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
  try {
    return await authenticate(req)
  } catch(err) {
    const failure=err as {name?:string,code?:string|number}
    const issues: Record<string,string> = {
      MongoParseError:'DATABASE_URI_INVALID',
      MongoServerSelectionError:'DATABASE_UNREACHABLE',
      MongoNetworkError:'DATABASE_UNREACHABLE',
      MongoNetworkTimeoutError:'DATABASE_UNREACHABLE',
      ENOTFOUND:'DATABASE_DNS',
      ECONNREFUSED:'DATABASE_UNREACHABLE',
      '18':'DATABASE_AUTH',
      '8000':'DATABASE_AUTH',
      '13':'DATABASE_PERMISSION',
    }
    const code=issues[String(failure.code)]??issues[String(failure.name)]??'ACCOUNT_UNAVAILABLE'
    console.error('Account request failed',code,failure.name,failure.code)
    return Response.json({error:'Accounts are temporarily unavailable. Reference: '+code,code},{status:503})
  }
}

async function authenticate(req:Request){
  if(!allowedOrigin(req)) return error('Invalid origin.',403)
  const parsed=fields.safeParse(await req.json().catch(()=>null))
  if(!parsed.success) return error('Enter a valid email and a password of 8–128 characters.',400)
  const {action,email,password,name}=parsed.data
  if(!process.env.MONGODB_URI)return error('Set the MongoDB connection string on the server to enable accounts.',503)
  const {users}=await db()
  let id:string
  let displayName:string
  if(action==='signup'){
    if(!name) return error('Enter your name.',400)
    id=randomUUID()
    const salt=randomBytes(16).toString('hex'), hash=await derive(password,salt,64) as Buffer
    try {
      await users.insertOne({_id:id,email,name,salt,hash:hash.toString('hex')})
    } catch(err) {
      if(err instanceof MongoServerError && err.code===11000)return error('This email already has an account. Sign in instead.',409)
      throw err
    }
    displayName=name
  }else{
    const row=await users.findOne({email})
    const hash=await derive(password,String(row?.salt??'unknown-account'),64) as Buffer
    if(!row||!timingSafeEqual(hash,Buffer.from(String(row.hash),'hex'))) return error('Check your email and password.',401)
    id=row._id
    displayName=row.name
  }
  await startSession(id,req)
  return Response.json({user:{name:displayName,email}})
}
export async function DELETE(req:Request){
  if(!allowedOrigin(req)) return error('Invalid origin.',403)
  await logout()
  return Response.json({ok:true})
}
