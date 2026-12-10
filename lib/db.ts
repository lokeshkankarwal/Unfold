import 'server-only'
import {MongoClient, ObjectId} from 'mongodb'

type User = {_id:string,email:string,name:string,salt:string,hash:string}
type Login = {_id:string,user_id:string,expires:Date}
type Saved = {_id:string,user_id:string,created_at:string,payload:Record<string,unknown>}
type Exchange = {_id?:ObjectId,user_id:string,contact:string,created_at:string,user:string,assistant:string}
type Usage = {_id:string,user_id:string,started:number,cost:number,pending:boolean}
let connection: ReturnType<typeof connect> | undefined

async function connect() {
  const uri=process.env.MONGODB_URI?.trim()
  if(!uri) throw Error('Set MONGODB_URI to enable accounts and chat.')
  const client=new MongoClient(uri,{serverSelectionTimeoutMS:5000})
  try {
    await client.connect()
    const database=client.db(process.env.MONGODB_DATABASE||'unfold')
    const users=database.collection<User>('users')
    const logins=database.collection<Login>('logins')
    const sessions=database.collection<Saved>('sessions')
    const exchanges=database.collection<Exchange>('exchanges')
    const usage=database.collection<Usage>('usage')
    const budget=database.collection<{_id:string,revision:number}>('budget')
    await Promise.all([
      users.createIndex({email:1},{unique:true}),
      logins.createIndex({expires:1},{expireAfterSeconds:0}),
      sessions.createIndex({user_id:1,created_at:-1}),
      exchanges.createIndex({user_id:1,contact:1,_id:-1}),
      usage.createIndex({user_id:1,started:-1}),
      budget.updateOne({_id:'global'},{$setOnInsert:{revision:0}},{upsert:true}),
    ])
    return {client,users,logins,sessions,exchanges,usage,budget}
  } catch(error) {
    await client.close()
    throw error
  }
}

export function db() {
  return connection??=connect().catch(error=>{connection=undefined;throw error})
}

export async function reserve(id:string,user:string,cost:number) {
  const {client,usage,budget}=await db()
  return client.withSession(session=>session.withTransaction(async()=>{
    // Serialize reservations before reading usage to enforce the shared cap.
    await budget.updateOne({_id:'global'},{$inc:{revision:1}},{session})
    const now=Date.now()
    if(await usage.findOne({_id:id},{session}))return 'duplicate'
    const recent=await usage.find({user_id:user,started:{$gt:now-86400000}},{session}).toArray()
    const minute=recent.filter(row=>row.started>now-60000)
    if(minute.some(row=>row.pending))return 'busy'
    if(minute.length>=6||recent.length>=50)return 'rate_limit'
    const [total]=await usage.aggregate<{cost:number}>([{$group:{_id:null,cost:{$sum:'$cost'}}}],{session}).toArray()
    if((total?.cost??0)+cost>1_000_000_000)return 'budget_reached'
    await usage.insertOne({_id:id,user_id:user,started:now,cost,pending:true},{session})
    return 'ok'
  }))
}

export async function settle(id:string,cost:number|null) {
  const {usage}=await db()
  await usage.updateOne({_id:id,pending:true},{$set:cost===null?{pending:false}:{pending:false,cost}})
}
