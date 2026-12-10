import {allowedOrigin} from '@/lib/security';
import {NextResponse} from 'next/server';
import {currentUser} from '@/lib/account';
import {db} from '@/lib/db';
import {z} from 'zod';
export async function DELETE(req:Request,{params}:{params:Promise<{id:string}>}){
 if(!allowedOrigin(req))return NextResponse.json({error:'Invalid origin'},{status:403});
 const {id}=await params;if(!z.uuid().safeParse(id).success)return NextResponse.json({error:'Invalid session'},{status:400});
 const user=await currentUser();if(!user)return NextResponse.json({error:'Please sign in.'},{status:401});
 const result=db().prepare('DELETE FROM sessions WHERE id=? AND user_id=?').run(id,user.id);
 return result.changes?NextResponse.json({deleted:true}):NextResponse.json({error:'Session not found.'},{status:404});
}
