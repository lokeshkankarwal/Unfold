import {allowedOrigin} from '@/lib/security';
import {NextResponse} from 'next/server';
import {currentUser} from '@/lib/account';
import {db} from '@/lib/db';
import {z} from 'zod';
export async function DELETE(req:Request,{params}:{params:Promise<{id:string}>}){
 if(!allowedOrigin(req))return NextResponse.json({error:'Invalid origin'},{status:403});
 const {id}=await params;if(!z.uuid().safeParse(id).success)return NextResponse.json({error:'Invalid session'},{status:400});
 const user=await currentUser();if(!user)return NextResponse.json({error:'Please sign in.'},{status:401});
 const result=await (await db()).sessions.deleteOne({_id:id,user_id:user.id});
 return result.deletedCount?NextResponse.json({deleted:true}):NextResponse.json({error:'Session not found.'},{status:404});
}
