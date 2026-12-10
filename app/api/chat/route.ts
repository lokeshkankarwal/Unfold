import {allowedOrigin} from '@/lib/security';
import {NextResponse} from 'next/server';
import {z} from 'zod';
import {openai} from '@/lib/ai/client';
import {roleInstructions,ADVICE} from '@/lib/ai/prompts';
import {relationship} from '@/lib/ai/voices';
import {mockReply} from '@/lib/ai/mock';
import {generalIdeas,scenarios} from '@/data/scenarios';
import {currentUser} from '@/lib/account';
import {db,reserve,settle} from '@/lib/db';
export const runtime='nodejs';
const schema=z.object({requestId:z.uuid(),contactId:z.string().regex(/^[a-zA-Z0-9-]{1,64}$/).optional(),kind:z.enum(['roleplay','advice']),action:z.enum(['start','message','end']).default('message'),character:z.string().trim().min(1).max(40).default('brother'),name:z.string().trim().min(1).max(50).default('Arjun'),scenario:z.string().max(40).default('free'),tone:z.enum(['playful','heartfelt','natural']).default('natural'),text:z.string().trim().max(1000).default(''),history:z.array(z.object({role:z.enum(['user','assistant']),content:z.string().max(1800)})).max(6).default([])});
const adviceSchema=z.object({nextStep:z.string().max(2000),openingLines:z.array(z.string().max(1000)).min(1).max(2),ifTheyDecline:z.string().max(2000)});
const adviceFormat={type:'json_schema' as const,name:'conversation_advice',strict:true,schema:{type:'object',properties:{nextStep:{type:'string'},openingLines:{type:'array',items:{type:'string'},minItems:1,maxItems:2},ifTheyDecline:{type:'string'}},required:['nextStep','openingLines','ifTheyDecline'],additionalProperties:false}};
function isMock() {return process.env.AI_MODE==='mock' || !process.env.OPENAI_API_KEY?.trim() || process.env.OPENAI_API_KEY==='your_openai_api_key_here'}
function fail(message:string,status=400,code='invalid_request') {return NextResponse.json({error:message,code},{status})}
export async function POST(req:Request) {
 // Reject cross-origin form submissions; no credentials or prompts are logged.
 if(!allowedOrigin(req))return fail('Please open Unfold directly to send a message.',403);
 if(Number(req.headers.get('content-length')||0)>16000)return fail('That message is a little long. Try a shorter version.',413);
 let body:unknown;try {const raw=await req.text();if(raw.length>16000)return fail('Please shorten your message.',413);body=JSON.parse(raw)}catch{return fail('We couldn’t read that message. Please try again.')}
 const parsed=schema.safeParse(body);if(!parsed.success)return fail('Please keep your message under 1,000 characters and try again.');
 const d=parsed.data;
 if(d.kind==='advice'&&!d.text)return fail('Tell us a little about the situation first.');
 const scenario=[...scenarios,...generalIdeas].find(s=>s.id===d.scenario&&(s.role==='any'||s.role===relationship(d.character)));
 if(d.kind==='roleplay'&&d.scenario!=='free'&&!scenario)return fail('Choose an idea for this contact or chat freely.');
 if(d.action==='message'&&!d.text)return fail('Type a message first.');
 const user=await currentUser();
 if(!user)return fail('Sign in to start a conversation.',401,'sign_in');
 const contact=d.kind==='roleplay'?d.contactId:undefined;
 if(contact){
  const recent=db().prepare('SELECT role,content FROM chat_messages WHERE user_id=? AND contact=? ORDER BY id DESC LIMIT 16').all(user.id,contact);
  d.history=recent.reverse().map(row=>({role:row.role==='user'?'user':'assistant',content:String(row.content)}));
 }
 function reply(text:string,mode:'mock'|'live'){
  if(contact && d.action==='message'){
   const connection=db(), now=new Date().toISOString();
   connection.prepare('INSERT INTO chat_messages(user_id,contact,role,content,created_at) VALUES (?,?,?,?,?),(?,?,?,?,?)')
    .run(user!.id,contact,'user',d.text,now,user!.id,contact,'assistant',text,now);
  }
  return NextResponse.json({text,mode});
 }
 if(isMock()){
  const result=mockReply(d.kind,d.text||[...d.history].reverse().find(m=>m.role==='user')?.content||'',d.scenario,d.action,d.tone,d.history.length,relationship(d.character));
  return 'text' in result && typeof result.text==='string'?reply(result.text,'mock'):NextResponse.json({...result,mode:'mock'});
 }

 const instructions=d.kind==='advice'?ADVICE:roleInstructions(d.character,d.action==='end');
 const context=d.kind==='advice'?'':JSON.stringify({fictionalRole:relationship(d.character),displayName:d.name,situation:scenario?.description??'Free chat. Let the user choose the topic.',tone:d.tone,action:d.action});
 const input=[{role:'user' as const,content:context||'Help me practise a respectful real-life conversation.'},...d.history,{role:'user' as const,content:d.text||(d.action==='end'?'End this practice. Offer one line I can use in real life.':'Start this fictional scenario with a short opening.') }];
 // Conservative UTF-8 byte upper bound on text tokens plus envelope allowance.
 // No unbounded context, tools, previous_response_id, or provider-side conversation.
 const size=()=>new TextEncoder().encode(instructions+JSON.stringify(input)).length+512;
 while(size()>6000&&input.length>2)input.splice(1,1);
 const inputBound=size();
 if(inputBound>6000)return fail('This conversation is getting long. Try a shorter message or start a fresh session.',400,'context_limit');
 const maxOutput=d.kind==='advice'?400:d.action==='end'?120:240;
 // Standard pricing configured conservatively: $0.10/M input, $0.50/M output.
 // nano-USD/token: 100 input, 500 output. Do not assume cache discounts.
 const reserved=inputBound*100+maxOutput*500;
 let gate:string;
 try {gate=reserve(d.requestId,user.id,reserved)} catch {return fail('Chat is taking a short break. Please try again later.',503,'budget_unavailable')}
 if(gate!=='ok'){
  if(gate==='budget_reached')return fail('Our small test budget has been used up. Your conversations are safe, and the pose gallery is still here.',403,'budget_reached');
  if(gate==='duplicate')return fail('This message has already been submitted. Please send a new message.',409,'duplicate');
  return fail(gate==='busy'?'Luna is still replying. Give her a moment.':'Let’s take a breather. You can send 6 messages a minute and 50 a day.',429,'rate_limit');
 }
 try{
  const response=await openai().responses.create({model:'gpt-6-luna',service_tier:'default',instructions,input,max_output_tokens:maxOutput,reasoning:{effort:'none'},store:false,...(d.kind==='advice'?{text:{format:adviceFormat}}:{})});
  const usage=response.usage;
  const actual=usage?Math.ceil(usage.input_tokens*100+usage.output_tokens*500):null;
  try {settle(d.requestId,actual)} catch {return fail('Your reply could not be finalised.',503,'accounting_unavailable')}
  if(response.status!=='completed'||!response.output_text)return fail('Luna couldn’t finish that reply. Try a shorter message.',502,'incomplete');
  if(d.kind==='advice'){
   const result=adviceSchema.safeParse(JSON.parse(response.output_text));if(!result.success)return fail('Luna couldn’t format that advice. Please try again.',502,'invalid_response');
   return NextResponse.json({...result.data,mode:'live'});
  }
  return reply(response.output_text,'live');
 }catch(err){
  const e=err as {code?:string;type?:string;status?:number};
  // Explicit pre-generation 4xx errors cost nothing; timeouts/5xx may have been billed.
  const definite=Boolean(e.status&&[400,401,403,404,429].includes(e.status));
  settle(d.requestId,definite?0:null);
  if(['insufficient_quota','api_key_spend_limit_exceeded','project_spend_limit_exceeded','organization_usage_limit_exceeded'].includes(e.code||'')||e.type==='insufficient_quota')return fail('Live chat is resting because API credits or a provider spending limit have been reached. You can still browse poses.',503,'credits_exhausted');
  if(e.status===429)return fail('Luna is getting a lot of messages. Please wait a moment and try again.',429,'provider_rate_limit');
  return fail('Luna couldn’t connect just now. Your message hasn’t been saved. Please try again later.',502,'connection_error');
 }
}
export function GET(){return NextResponse.json({mode:isMock()?'mock':'live'})}
