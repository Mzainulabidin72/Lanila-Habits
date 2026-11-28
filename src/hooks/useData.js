import {useState,useEffect,useCallback,useRef} from 'react';import {sb,ok,pg} from '../lib/supabase';import {today} from '../lib/habits';import {achievements,queueAchievementUnlocks} from '../lib/achievements';import {toast} from '../lib/theme';
export default function useData(){
 const[s,set]=useState({loading:true,error:'',user:null,habits:[],paused:[],comp:{},completionAt:{},refl:[]}),[rec,setRec]=useState(false);
 const load=useCallback(async()=>{set(p=>({...p,loading:!p.user,error:''}));try{const{data:{session},error}=await sb.auth.getSession();if(error)throw error;
  if(!session){set({loading:false,error:'',user:null,habits:[],paused:[],comp:{},completionAt:{},refl:[]});return null}
  const u=session.user,user={id:u.id,email:u.email,name:u.user_metadata?.name||u.email.split('@')[0],since:u.created_at,verified:!!u.email_confirmed_at,avatar:u.user_metadata?.avatar_url};
  set(p=>({...p,user,error:''}));
  const[h,c,r]=await Promise.all([ok(sb.from('lh_habits').select('*').in('status',['active','paused']).order('id')),pg(()=>sb.from('lh_completions').select('habit_id,date,value,updated_at').order('id')),ok(sb.from('lh_reflections').select('date,mood,went_well,improvement').order('date',{ascending:false}).limit(60))]);
  const comp={},completionAt={};c.forEach(x=>{const key=x.habit_id+'|'+x.date;comp[key]=x.value;if(x.updated_at)completionAt[key]=x.updated_at});
  set({loading:false,error:'',user,habits:h.filter(x=>x.status==='active'),paused:h.filter(x=>x.status==='paused'),comp,completionAt,refl:r});return null
 }catch(x){const message='Data gagal dimuat. Periksa koneksi dan konfigurasi Supabase, lalu coba lagi.';
  set(p=>({...p,loading:false,error:message}));return x}},[]);
 useEffect(()=>{load();const{data:{subscription}}=sb.auth.onAuthStateChange(e=>{if(e==='PASSWORD_RECOVERY')setRec(true);if(e==='SIGNED_OUT')set(p=>({...p,user:null}))});return()=>subscription.unsubscribe()},[load]);
 const uref=useRef();uref.current=s.user;
 useEffect(()=>{const f=async()=>{if(document.visibilityState!=='visible')return;const{data:{session}}=await sb.auth.getSession(); // sinkron login/logout dari aplikasi lain
  if(!session&&uref.current)set(p=>({...p,user:null}));else if(session&&!uref.current)load()};
  document.addEventListener('visibilitychange',f);return()=>document.removeEventListener('visibilitychange',f)},[load]);
 const setV=async(id,v)=>{const d=today(),n=Number(v)||0,key=id+'|'+d,previous=s.comp[key],before=achievements(s.habits,s.comp);set(p=>({...p,error:'',comp:{...p.comp,[key]:n}}));
  try{await ok(sb.from('lh_completions').upsert({habit_id:id,user_id:s.user.id,date:d,value:n},{onConflict:'habit_id,date'}));
   const fresh=queueAchievementUnlocks(before,achievements(s.habits,{...s.comp,[key]:n}),s.user.id);
   if(fresh.length)toast(`Pencapaian baru: ${fresh.map(a=>a[1]).join(', ')} · +${fresh.reduce((n,a)=>n+a[6],0)} XP`);
  }
  catch{set(p=>{const comp={...p.comp};if(previous===undefined)delete comp[key];else comp[key]=previous;
   return{...p,comp,error:'Penyelesaian kebiasaan gagal disimpan. Periksa koneksi lalu coba lagi.'}})}};
 return{...s,rec,clearRec:()=>setRec(false),load,setV};
}
