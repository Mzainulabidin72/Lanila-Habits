import {useState} from 'react';
import {sb} from '../lib/supabase';
import AuthLayout from '../components/AuthLayout';
import PasswordInput from '../components/PasswordInput';
import {useT} from '../lib/i18n';

const EMAIL=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const strengthFor=password=>{
 const score=[
  password.length>=8,
  password.length>=12,
  /[a-z]/.test(password)&&/[A-Z]/.test(password),
  /\d/.test(password),
  /[^A-Za-z0-9]/.test(password),
 ].filter(Boolean).length;
 return score<2?1:score<3?2:score<4?3:4;
};

export default function Auth({onDone}){
 const t=useT(),[mode,setMode]=useState('login'),[f,setF]=useState({name:'',email:'',p:'',p2:''}),[err,setErr]=useState(''),[info,setInfo]=useState(''),[busy,setBusy]=useState(false);
 const reg=mode==='register',fg=mode==='forgot',u=k=>e=>setF({...f,[k]:e.target.value}),sw=m=>{setMode(m);setErr('');setInfo('')};
 const go=async e=>{
  e.preventDefault();
  if(busy)return;
  setErr('');setInfo('');
  const email=f.email.trim();
  if(!email)return setErr(t('au.email'));
  if(!EMAIL.test(email))return setErr(t('au.emailInvalid'));
  if(reg&&f.name.trim().length<2)return setErr(t('au.name'));
  if(!fg&&!f.p)return setErr(t('au.passwordRequired'));
  if(reg&&f.p.length<8)return setErr(t('au.passwordShort'));
  if(reg&&f.p!==f.p2)return setErr(t('pw.match'));
  setBusy(true);
  try{
   if(fg){
    const{error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin});
    if(error)throw error;
    setInfo(t('au.sent'));
    return;
   }
   if(reg){
    const{data,error}=await sb.auth.signUp({email,password:f.p,options:{data:{name:f.name.trim()},emailRedirectTo:location.origin}});
    if(error)throw error;
    if(!data.user){setErr(t('au.regFail'));return}
    if(Array.isArray(data.user.identities)&&data.user.identities.length===0){setInfo(t('au.regPending'));return}
    if(!data.session){sw('login');setInfo(t('au.created'));return}
   }else{
    const{error}=await sb.auth.signInWithPassword({email,password:f.p});
    if(error)throw error;
   }
   const message=await onDone();
   if(message)setErr(message);
  }catch(error){
   const message=error?.message||'';
   if(fg)setErr(t('au.resetFail'));
   else if(reg)setErr(/already registered|already been registered|already exists|email_exists/i.test(message)?t('au.exists'):t('au.regFail'));
   else setErr(/confirm/i.test(message)?t('au.unconfirmed'):t('au.bad'));
  }finally{setBusy(false)}
 };
 const strength=strengthFor(f.p);
 return <AuthLayout animationKey={mode}><h1>{fg?t('au.forgot'):reg?t('au.createT'):t('au.login')}</h1><p className="mu">{fg?t('au.forgotSub'):reg?t('au.regSub'):t('au.welcome')}</p>
  <form onSubmit={go} noValidate>
   {reg&&<><label htmlFor="n">{t('au.fullname')}</label><input id="n" autoComplete="name" required maxLength={80} aria-invalid={!!err&&f.name.trim().length<2} placeholder={t('au.fullname')} value={f.name} onChange={u('name')}/></>}
   <label htmlFor="e">Email</label><input id="e" type="email" autoComplete="email" required aria-invalid={!!err&&(!f.email.trim()||!EMAIL.test(f.email.trim()))} placeholder={t('au.emailPh')} value={f.email} onChange={u('email')}/>
   {!fg&&<><label htmlFor="p">{t('au.password')}</label><PasswordInput id="p" required placeholder={t('au.pwPh')} autoComplete={reg?'new-password':'current-password'} aria-invalid={!!err&&(!f.p||(reg&&f.p.length<8))} value={f.p} onChange={u('p')}/>
    {reg&&f.p&&<div className="authx-strength" role="status" aria-live="polite"><span>{t('au.strength')}</span><b data-strength={strength}>{t('au.strength'+strength)}</b></div>}</>}
   {reg&&<><label htmlFor="p2">{t('au.confirm')}</label><PasswordInput id="p2" required placeholder={t('au.confirmPh')} autoComplete="new-password" aria-invalid={!!err&&f.p!==f.p2} value={f.p2} onChange={u('p2')}/></>}
   {mode==='login'&&<div className="fgl"><a href="#" className="alk" onClick={e=>{e.preventDefault();sw('forgot')}}>{t('au.forgot')}</a></div>}
   <div className="err" role="alert">{err}</div>{info&&<p role="status" style={{color:'var(--ok)'}}>{info}</p>}
   <button className="btn lb" style={{width:'100%'}} disabled={busy} aria-busy={busy}>{busy?t('au.busy'):fg?t('au.sendLink'):reg?t('au.signup'):t('au.login')}</button></form>
  <p className="authx-alt">{mode==='login'?<>{t('au.noAcc')} <a href="#" className="alk" onClick={e=>{e.preventDefault();sw('register')}}>{t('au.signup')}</a></>:<a href="#" className="alk" onClick={e=>{e.preventDefault();sw('login')}}>{t('au.back')}</a>}</p></AuthLayout>;
}
