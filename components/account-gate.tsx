'use client'
import {useEffect,useState,type FormEvent,type ReactNode} from 'react'
type User={name:string,email:string}

export default function AccountGate({children}:{children:(user:User,logout:()=>Promise<void>)=>ReactNode}){
  const [user,setUser]=useState<User|null>(null),[loading,setLoading]=useState(true)
  const [signup,setSignup]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('')
  useEffect(()=>{
    fetch('/api/account',{cache:'no-store'}).then(async r=>{
      if(!r.ok)throw Error()
      setUser((await r.json()).user)
    }).catch(()=>setError('Couldn’t load your account. Please try again.')).finally(()=>setLoading(false))
  },[])
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault()
    if(busy)return
    setBusy(true);setError('')
    const form=new FormData(e.currentTarget)
    try{
      const r=await fetch('/api/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:signup?'signup':'signin',name:form.get('name')??undefined,email:String(form.get('email')).trim(),password:form.get('password')})})
      const data=await r.json().catch(()=>null)
      if(!r.ok||!data?.user)throw Error(data?.error||'Accounts are temporarily unavailable. Please try again shortly.')
      setUser(data.user)
    }catch(err){setError(err instanceof Error?err.message:'Please try again.')}finally{setBusy(false)}
  }
  async function logout(){
    const response=await fetch('/api/account',{method:'DELETE'})
    if(!response.ok)throw Error('Couldn’t sign out. Please try again.')
    setError('');setUser(null);setSignup(false)
  }
  if(loading)return <main className="account-page" aria-busy="true">Loading…</main>
  if(user)return children(user,logout)
  return <main className="account-page"><section className="login-card">
    <b className="logo">unfold</b><h1>{signup?'Create account':'Sign in'}</h1>
    <form onSubmit={submit} key={String(signup)}>
      {signup&&<label>Name<input name="name" autoComplete="name" required maxLength={80}/></label>}
      <label>Email<input name="email" type="email" autoComplete="email" required maxLength={254}/></label>
      <label>Password<input name="password" type="password" autoComplete={signup?'new-password':'current-password'} minLength={8} maxLength={128} required/></label>
      {error&&<p role="alert">{error}</p>}
      <button disabled={busy} className="primary-button">{busy?'Please wait…':signup?'Create account':'Sign in'}</button>
    </form>
    <button disabled={busy} className="text-button" onClick={()=>{setError('');setSignup(!signup)}}>{signup?'Already have an account? Sign in':'New here? Create an account'}</button>
  </section></main>
}
