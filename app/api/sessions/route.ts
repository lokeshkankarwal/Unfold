import {allowedOrigin} from '@/lib/security';
import {NextResponse} from 'next/server';
import {currentUser} from '@/lib/account';
import {db} from '@/lib/db';
import {randomUUID} from 'node:crypto';
import {z} from 'zod';
const session=z.object({kind:z.enum(['roleplay','advice']),title:z.string().trim().min(1).max(100),character_name:z.string().max(50).nullable().optional(),scenario_id:z.string().max(40).nullable().optional(),messages:z.array(z.object({role:z.enum(['user','assistant']),content:z.string().max(10000)})).min(1).max(250)});
export async function GET(){
 const user=await currentUser();if(!user)return NextResponse.json({error:'Please sign in.'},{status:401});
 const rows=db().prepare('SELECT id,created_at,payload FROM sessions WHERE user_id=? ORDER BY created_at DESC LIMIT 50').all(user.id);
 return NextResponse.json({sessions:rows.map(r=>({...JSON.parse(String(r.payload)),id:r.id,created_at:r.created_at}))});
}
export async function POST(req:Request){
 if(!allowedOrigin(req))return NextResponse.json({error:'Invalid origin'},{status:403});
 const user=await currentUser();if(!user)return NextResponse.json({error:'Please sign in.'},{status:401});
 let body;try{const raw=await req.text();if(raw.length>100000)return NextResponse.json({error:'Session is too long.'},{status:413});body=session.safeParse(JSON.parse(raw))}catch{return NextResponse.json({error:'Invalid session'},{status:400})}
 if(!body.success)return NextResponse.json({error:'Please check your session title and try again.'},{status:400});
 const id=randomUUID();
 db().prepare('INSERT INTO sessions VALUES(?,?,?,?)').run(id,user.id,new Date().toISOString(),JSON.stringify(body.data));
 return NextResponse.json({id});
}
