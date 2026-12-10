import {currentUser} from '@/lib/account'
import {db} from '@/lib/db'

export async function GET() {
  const user = await currentUser()
  if (!user) return Response.json({error:'Sign in to load chats.'},{status:401})
  const rows = db().prepare('SELECT contact, role, content, created_at FROM chat_messages WHERE user_id=? ORDER BY id').all(user.id)
  return Response.json({rows},{headers:{'Cache-Control':'no-store'}})
}
