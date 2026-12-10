'use client'
import {useState,useRef,useEffect} from 'react'
import {poses,type Pose} from '@/data/poses'
import {similarPoses} from '@/data/similar-poses'
import {Search,Bookmark,X,ChevronDown,ArrowLeft} from 'lucide-react'
const filters={occasion:'Occasion',people:'People',outfit:'Outfit',location:'Location',vibe:'Vibe'}
const keys=Object.keys(filters) as (keyof typeof filters)[]
export default function Gallery(){
 const [q,search]=useState(''),[pick,filter]=useState<Record<string,string>>({}),[saved,save]=useState<string[]>([]),[only,toggle]=useState(false),[pose,view]=useState<Pose|null>(null),[limit,more]=useState(16),[broken,fail]=useState<string[]>([])
 const [similarLimit,setSimilarLimit]=useState(12)
 const [mirrored,setMirrored]=useState(false)
 const dialog=useRef<HTMLDialogElement>(null)
 useEffect(()=>{if(pose){setMirrored(false);setSimilarLimit(12);dialog.current?.showModal();dialog.current?.scrollTo(0,0)}else dialog.current?.close()},[pose])
 const terms=q.toLowerCase().replace(/single|alone/g,'solo').replace(/friends|couple/g,'group').replace(/shaadi/g,'wedding').replace(/mandir/g,'temple').replace(/sari\b/g,'saree').split(/[^a-z0-9]+/).filter(w=>w&&!['a','my','with','at','the','for','in','on','of','pic','picture','photo','pose','poses','visit','wearing'].includes(w))
 const pool=poses.filter(p=>!broken.includes(p.id))
 const found=pool.filter(p=>(!only||saved.includes(p.id))&&keys.every(k=>!pick[k]||pick[k]===p[k])&&terms.every(w=>[p.alt,p.title,...keys.map(k=>p[k]),p.occasion==='Birthday'?'party':'',p.location==='Wedding venue'?'family function':'',/Saree|Kurta|Lehenga/.test(p.outfit)?'traditional ethnic':''].join(' ').toLowerCase().includes(w)))
 function mark(p:Pose){save(old=>old.includes(p.id)?old.filter(x=>x!==p.id):[...old,p.id])}
 function tile(p:Pose){return <article key={p.id}><button className="tile" onClick={()=>view(p)}><img loading="lazy" onError={()=>fail(old=>old.includes(p.id)?old:[...old,p.id])} src={p.image+'560&q=80'} alt={p.alt}/><span>{p.instruction}</span></button><button aria-label={'Bookmark '+p.alt} className="pin" onClick={()=>mark(p)}><Bookmark size={17} fill={saved.includes(p.id)?'currentColor':'none'}/></button></article>}
 const similar = pose ? similarPoses(pose,pool) : []
 return <section className="gallery"><div className="searchbox"><Search size={20}/><input type="search" aria-label="Search poses" placeholder="Search poses, outfits or places" value={q} onChange={e=>search(e.target.value)}/></div>
 <div className="filters">{keys.map(k=><label key={k} className={pick[k]?'active':''}><select aria-label={filters[k]} value={pick[k]||''} onChange={e=>filter({...pick,[k]:e.target.value})}><option value="">{filters[k]}</option>{Array.from(new Set(poses.map(p=>p[k]))).sort().map(v=><option key={v}>{v}</option>)}</select><ChevronDown size={14}/></label>)}<button className={only?'active':''} onClick={()=>toggle(!only)}><Bookmark size={16}/> Saved</button>{(q||only||Object.values(pick).some(Boolean))&&<button onClick={()=>{filter({});search('');toggle(false)}}>Clear</button>}</div>
 <div className="tiles">{found.slice(0,limit).map(tile)}</div>{!found.length&&<p>{only?'No saved poses match.':'No matching poses. Try another filter.'}</p>}{found.length>limit&&<button className="more" onClick={()=>more(limit+16)}>Show more</button>}
 <dialog ref={dialog} onClose={()=>view(null)} onClick={e=>{if(e.target===dialog.current)view(null)}}>{pose&&<div className="focus"><div className="row"><button onClick={()=>view(null)}><ArrowLeft/> Poses</button><button onClick={()=>mark(pose)}><Bookmark fill={saved.includes(pose.id)?'currentColor':'none'}/> Save</button></div><img style={{transform:mirrored?'scaleX(-1)':undefined}} className="large" src={pose.image+'1100&q=85'} alt={pose.alt}/><p>{pose.instruction}</p><button className="mirror-pose" aria-pressed={mirrored} onClick={()=>setMirrored(!mirrored)}>Mirror pose</button><a href={pose.source} target="_blank" rel="noreferrer">View on {pose.provider}</a>{similar.length > 0 && <section><h2>Similar poses <small>({similar.length})</small></h2><div className="tiles">{similar.slice(0,similarLimit).map(tile)}</div>{similarLimit<similar.length&&<button className="more" onClick={()=>setSimilarLimit(n=>n+12)}>More similar poses</button>}</section>}</div>}</dialog></section>
}
