import {currentUser} from '@/lib/account'
import {db} from '@/lib/db'

export async function GET() {
  const user = await currentUser()
  if (!user) return Response.json({error:'Sign in to load chats.'},{status:401})
  const exchanges=await (await db()).exchanges.find({user_id:user.id}).sort({_id:1}).toArray()
  const rows=exchanges.flatMap(({contact,created_at,user,assistant})=>[
    {contact,created_at,role:'user',content:user},
    {contact,created_at,role:'assistant',content:assistant},
  ])
  return Response.json({rows},{headers:{'Cache-Control':'no-store'}})
}
