'use client'
import {useState,useEffect,useRef} from 'react'
import {ArrowLeft,Plus,Send,Camera,Bookmark,Check,RotateCcw,Edit3,X} from 'lucide-react'
import {uuid} from '@/lib/id'
type Contact={id:string,name:string,relation:string,photo?:string}
type Line={role:'user'|'assistant',content:string,time:string}
type Thread={lines:Line[],draft:string,done?:boolean,saved?:boolean,error?:string}
const blank:Thread={lines:[],draft:''}
const initial:Contact[]=[
 ['friend','Friend'],['brother','Brother'],['father','Father'],['mother','Mother'],
 ['sister','Sister'],['girlfriend','Girlfriend'],['boyfriend','Boyfriend'],['wife','Wife'],['crush','Crush'],
].map(([id,label])=>({id,name:label,relation:label}))
const retiredPresets=new Set(['side-chick','club'])
const line=(content:string,role:Line['role']='assistant'):Line=>({role,content,time:new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})})
function Avatar({person}:{person:Contact}){return <span className={'avatar hue'+person.name.charCodeAt(0)%5}>{person.photo?<img alt="" src={person.photo}/>:person.name.slice(0,1).toUpperCase()}</span>}
export default function Chats({save,owner}:{owner:string,save:(body:object)=>Promise<boolean>}){
 const [people,setPeople]=useState<Contact[]>(initial),[selected,select]=useState('friend'),[open,setOpen]=useState(false),[edit,setEdit]=useState<Contact|null>(null),[threads,setThreads]=useState<Record<string,Thread>>({}),[pending,setPending]=useState(''),[warning,warn]=useState('')
 const [loading,setLoading]=useState(true),[loadError,setLoadError]=useState('')
 useEffect(()=>{
  let active=true
  fetch('/api/threads').then(async response=>{
   if(!response.ok)throw Error()
   const {rows}=await response.json() as {rows:{contact:string,role:Line['role'],content:string,created_at:string}[]}
   const restored:Record<string,Thread>=Object.create(null)
   for(const row of rows){
    const thread=restored[row.contact]??={lines:[],draft:''}
    thread.lines.push({role:row.role,content:row.content,time:new Date(row.created_at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})})
   }
   if(active)setThreads(restored)
  }).catch(()=>{if(active)setLoadError('Couldn’t load chats. Refresh to try again.')}).finally(()=>{if(active)setLoading(false)})
  return ()=>{active=false}
 },[])
 const bottom=useRef<HTMLDivElement>(null)
 const key='unfold.contacts.'+owner
 useEffect(()=>{try{const local=localStorage.getItem(key);if(local){const contacts=(JSON.parse(local) as Contact[]).filter(contact=>!retiredPresets.has(contact.id));setPeople([...contacts,...initial.filter(c=>!contacts.some(p=>p.id===c.id))])}}catch{}},[key])
 const person=people.find(c=>c.id===selected)||people[0], id=person.id,t=threads[id]||blank
 function patch(changes:Partial<Thread>){setThreads(prev=>({...prev,[id]:{...(prev[id]||blank),...changes}}))}
 function choose(contact:Contact){select(contact.id);setOpen(true)}
 useEffect(()=>{bottom.current?.scrollIntoView({block:'nearest'})},[id,t.lines,pending,open])
 async function send(end=false){
 const text=end?'':t.draft.trim();if(loading||loadError||pending||(!text&&!end))return
 const lines=text?[...t.lines,line(text,'user')]:t.lines
 setPending(id);patch({lines,draft:'',error:'',saved:false})
 try{
 const response=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({requestId:uuid(),kind:'roleplay',contactId:id,action:end?'end':'message',character:person.relation,name:person.name,text,history:t.lines.slice(-6).map(({content,role})=>({content:content.slice(0,1800),role}))})})
 const d=await response.json();if(!response.ok)throw Error(d.error)
 patch({lines:[...lines,line(d.text)],done:end})
 }catch(e){patch({...t,error:(e as Error).message})}finally{setPending('')}
 }
 async function photo(file?:File){
 if(!file||!edit)return
 try{const img=await createImageBitmap(file);const canvas=document.createElement('canvas');canvas.width=canvas.height=192;const w=Math.min(img.width,img.height);canvas.getContext('2d')!.drawImage(img,(img.width-w)/2,(img.height-w)/2,w,w,0,0,192,192);img.close();const preview=canvas.toDataURL('image/jpeg',.84);setEdit(current=>current?.id===edit.id?{...current,photo:preview}:current)}catch{warn('Choose a JPG, PNG or WebP photo.')}
 }
 return <div className={'inbox '+(open?'in-chat':'')}>
 <aside className="contacts"><div className="row"><h2>Chats</h2><button aria-label="Add contact" onClick={()=>{warn('');setEdit({id:uuid(),name:'',relation:''})}}><Plus/></button></div>
 {people.map(c=><button key={c.id} className={'contact '+(id===c.id?'active':'')} onClick={()=>choose(c)}><Avatar person={c}/><span><b>{c.name}</b><small className="contact-preview">{threads[c.id]?.lines.at(-1)?.content || 'No messages yet'}</small></span></button>)}</aside>
 <section className="conversation"><header className="row"><button className="back" aria-label="Back to contacts" onClick={()=>setOpen(false)}><ArrowLeft/></button><button className="contact" aria-label="Edit contact" onClick={()=>{warn('');setEdit(person)}}><Avatar person={person}/><span><b>{person.name} <Edit3 size={13}/></b><small>{person.relation} · AI</small></span></button>
 {t.lines.length>0&&<><button title="Save chat" aria-label="Save chat" disabled={!!pending||t.saved} onClick={async()=>{setPending(id);try{if(await save({kind:'roleplay',title:person.name,character_name:person.name,messages:t.lines.map(({role,content})=>({role,content}))}))patch({saved:true})}finally{setPending('')}}}>{t.saved?<Check/>:<Bookmark/>}</button>{!t.done&&<button disabled={!!pending} onClick={()=>send(true)} title="End chat and get a real-life line">End</button>}</>}</header>
 <div className="thread">{!t.lines.length&&<div className="intro"><Avatar person={person}/><h2>{person.name}</h2><small>{person.relation} · AI chat</small></div>}
 {t.lines.map((m,i)=><div key={i} className={'msg '+m.role}>{t.done&&i===t.lines.length-1&&<b>Try saying</b>}{m.content}<time>{m.time}</time></div>)}{pending===id&&<div className="msg">…</div>}{loadError&&<p role="alert">{loadError}</p>}{t.error&&<p role="alert">{t.error}</p>}<div ref={bottom}/></div>
 {t.done?<button className="fresh" onClick={()=>patch({lines:t.lines.slice(0,-1),done:false,saved:false,error:''})}><RotateCcw size={16}/> Continue chat</button>:<form className="compose" onSubmit={e=>{e.preventDefault();send()}}><input aria-label="Message" placeholder="Message" value={t.draft} maxLength={1000} onChange={e=>patch({draft:e.target.value})}/><button disabled={loading||!!loadError||!t.draft.trim()||!!pending} aria-label="Send"><Send size={19}/></button></form>}
 </section>
 {edit&&<div className="modal-overlay" onClick={()=>setEdit(null)}><form role="dialog" aria-label="Contact details" className="account-modal editor" onClick={e=>e.stopPropagation()} onSubmit={e=>{e.preventDefault();const c={...edit,name:edit.name.trim(),relation:edit.relation.trim()};if(!c.name||!c.relation)return warn('Enter a name and relationship.');const list=people.some(x=>x.id===c.id)?people.map(x=>x.id===c.id?c:x):[c,...people];try{localStorage.setItem(key,JSON.stringify(list))}catch{return warn('Storage full. Try a smaller photo.')};setPeople(list);choose(c);setEdit(null)}}>
 <button type="button" className="modal-close" aria-label="Close" onClick={()=>setEdit(null)}><X/></button><h2>Contact details</h2><label className="pick"><Avatar person={edit}/><Camera size={18}/> Change photo<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>photo(e.target.files?.[0])}/></label>{edit.photo&&<button type="button" onClick={()=>setEdit({...edit,photo:undefined})}>Remove photo</button>}
 <label>Name<input autoFocus required maxLength={50} value={edit.name} onChange={e=>setEdit({...edit,name:e.target.value})}/></label><label>Relationship<input readOnly={edit.id==='crush'} required placeholder="e.g. Cousin" maxLength={40} value={edit.relation} onChange={e=>setEdit({...edit,relation:e.target.value})}/></label><small>Contact and photo stay on this device.</small>{warning&&<p>{warning}</p>}<button className="primary-button">Save contact</button></form></div>}
 </div>
}
