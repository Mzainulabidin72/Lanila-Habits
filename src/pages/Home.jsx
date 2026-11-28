import {useState,useEffect} from 'react';import {sb,ok} from '../lib/supabase';import {today,addD,dow,sched,st,streaks,dayRatio,cons,weekDays,weekRate} from '../lib/habits';import {achievements} from '../lib/achievements';import {toast} from '../lib/theme';
import HabitCard from '../components/HabitCard';import Icon from '../components/Icon';
import PageHeader from '../components/PageHeader';
import {REC} from '../lib/templates';
const DN=['Sen','Sel','Rab','Kam','Jum','Sab','Min'],SL={done:'selesai',part:'sebagian',miss:'terlewat',open:'akan datang / belum',none:'tidak terjadwal'},SY={done:'✓',part:'•',miss:'×',open:'',none:''};
const MO=[[4,'😊','Baik'],[3,'😐','Biasa'],[2,'😔','Kurang baik']],lnk={display:'inline-flex',alignItems:'center',gap:6,textDecoration:'none'};
const greet=()=>{const h=+new Date().toLocaleString('en-GB',{timeZone:'Asia/Jakarta',hour:'numeric',hour12:false});return h<11?'Selamat pagi':h<15?'Selamat siang':h<19?'Selamat sore':'Selamat malam'};
function NewUser({habits,load,onSkip}){
 const[cat,setCat]=useState(null),[busy,setBusy]=useState('');
 const items=cat?REC[cat].map(r=>[cat,r]):Object.entries(REC).map(([c,v])=>[c,v[0]]);
 const add=async(c,r)=>{setBusy(r[1]);try{await ok(sb.from('lh_habits').insert({name:r[1],icon:r[0],category:c,frequency:'daily',target_value:r[3],unit:r[4],start_date:today()}));toast('Kebiasaan ditambahkan');await load()}catch(e){toast(e.message)}setBusy('')};
 const steps=[['Profil',true],['Pilih kategori',!!cat],['Buat kebiasaan 0/1',false],['Selesaikan hari 0/1',false]],pct=Math.round(steps.filter(s=>s[1]).length/4*100);
 return <><PageHeader title={`${greet()} 👋`} description="Mari mulai dengan satu kebiasaan kecil hari ini."/>
  <div className="chips" role="group" aria-label="Kategori">{Object.keys(REC).map(c=><button key={c} className={'btn '+(cat===c?'p':'')} aria-pressed={cat===c} onClick={()=>setCat(cat===c?null:c)}>{c}</button>)}</div>
  <div className="dash"><section className="panel"><h2 style={{margin:0}}>Mulai membangun kebiasaanmu</h2><p className="mu" style={{margin:'.2rem 0 .8rem'}}>{cat?`Rekomendasi kategori ${cat}.`:'Rekomendasi populer. Pilih kategori untuk melihat lebih banyak.'}</p>
    {items.map(([c,r])=>{const has=habits.some(h=>h.name===r[1]);return <div key={c+r[1]} className="card h"><div className="ic" aria-hidden="true">{r[0]}</div><div className="sp"><b>{r[1]}</b><div className="mu">{r[2]}</div></div><button className="btn" disabled={has||busy===r[1]} onClick={()=>add(c,r)}>{has?'Ditambahkan ✓':'Tambah'}</button></div>})}
    <div className="row" style={{marginTop:'.8rem',flexWrap:'wrap'}}><a className="btn p" style={lnk} href="#new" onClick={onSkip}><Icon n="plus" s={16}/>Mulai membuat kebiasaan</a><button className="btn" onClick={onSkip}>Lewati untuk sekarang</button></div></section>
   <section className="panel"><b>Mulai perjalananmu</b><div style={{margin:'.7rem 0',display:'grid',gap:'.4rem'}}>{steps.map(([l,d])=><div key={l} className="row" style={{color:d?'var(--tx)':'var(--mu)'}}><span style={{color:d?'var(--ok)':'var(--mu)',width:20}}>{d?<Icon n="check" s={18}/>:'○'}</span>{l}</div>)}</div>
    <div className="bar" role="progressbar" aria-valuenow={pct} aria-valuemin="0" aria-valuemax="100"><i style={{width:pct+'%'}}/></div></section></div></>;
}
function Dash({user,habits,comp,refl,setV,load}){
 const[qa,setQa]=useState(false),[goalState,setGoalState]=useState({completed:0,active:[],activeCount:0,error:false}),[q,setQ]=useState({name:'',cat:'Kesehatan'}),[busy,setBusy]=useState(false),[note,setNote]=useState(''),[rs,setRs]=useState('');
 useEffect(()=>{sb.from('lh_goals').select('*').order('id',{ascending:false}).then(({data,error})=>{
  if(error){setGoalState(p=>({...p,error:true}));return}
  const rows=data||[],active=rows.filter(x=>x.status!=='completed');setGoalState({completed:rows.filter(x=>x.status==='completed').length,active:active.slice(0,3),activeCount:active.length,error:false})
 })},[]);
 const t=today(),date=new Date().toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Jakarta'});
 const list=habits.filter(h=>sched(h,t)),dn=list.filter(h=>st(comp,h,t)==='done').length,pc=list.length?Math.round(dn/list.length*100):0;
 const all=habits.map(h=>streaks(comp,h)),cur=Math.max(0,...all.map(x=>x.cur)),best=Math.max(0,...all.map(x=>x.best));
 const wk=weekDays(comp,habits),rate=weekRate(wk);
 const ach=achievements(habits,comp,goalState.completed),un=ach.filter(a=>a[3]>=a[4]).sort((a,b)=>(b[9]||'').localeCompare(a[9]||'')).slice(0,3),nx=ach.filter(a=>a[3]<a[4]).sort((a,b)=>b[3]/b[4]-a[3]/a[4])[0],rf=refl.find(r=>r.date===t),sel=rf?(rf.mood>=4?4:rf.mood===3?3:2):null;
 const upcoming=habits.flatMap(h=>Array.from({length:7},(_,i)=>addD(t,i+1)).filter(d=>sched(h,d)).map(d=>({d,h}))).sort((a,b)=>a.d.localeCompare(b.d)).slice(0,5);
 const quick=async e=>{e.preventDefault();const name=q.name.trim();if(!name)return;setBusy(true);
  try{await ok(sb.from('lh_habits').insert({name,icon:'⭐',category:q.cat,frequency:'daily',target_value:1,unit:'',start_date:today()}));setQ({...q,name:''});setQa(false);await load()}catch(x){toast(x.message)}setBusy(false)};
 useEffect(()=>{setNote(rf?.went_well||'')},[rf?.went_well]);
 const mood=async m=>{setRs('saving');try{await ok(sb.from('lh_reflections').upsert({user_id:user.id,date:t,mood:m},{onConflict:'user_id,date'}));await load();setRs('saved')}catch{setRs('err')}};
 const saveNote=async e=>{e.preventDefault();if(!rf)return;setRs('saving');try{await ok(sb.from('lh_reflections').upsert({user_id:user.id,date:t,mood:rf.mood,went_well:note.trim()},{onConflict:'user_id,date'}));await load();setRs('saved')}catch{setRs('err')}};
 return <><PageHeader title={`${greet()}, ${user.name.split(' ')[0]} 👋`} description={date} action={<span className="chip" style={{color:'var(--ac)'}}><Icon n="flame" s={16}/><b>{cur} hari</b></span>}/>
  <div className="stats" data-motion-reveal>{[['Kebiasaan hari ini',list.length,'Terjadwal'],['Selesai',`${dn}/${list.length}`,`${pc}% hari ini`],['Streak',`${cur} hari`,cur?'Berturut-turut':'Belum ada'],['Konsistensi',rate==null?'–':rate+'%','Minggu ini']].map(([a,b,c])=><div key={a} className="card"><span className="mu">{a}</span><b>{b}</b><span className="mu">{c}</span></div>)}</div>
  <div className="dash2">
   <section className="panel s4"><div className="row" style={{marginBottom:'.7rem'}}><h2 className="sp" style={{margin:0}}>Kebiasaan Hari Ini</h2><button className="btn p" style={lnk} onClick={()=>setQa(!qa)} aria-expanded={qa}><Icon n="plus" s={16}/>Tambah kebiasaan</button></div>
    {qa&&<form className="card" onSubmit={quick}><label htmlFor="qn">Nama kebiasaan</label><input id="qn" maxLength={80} autoFocus value={q.name} onChange={e=>setQ({...q,name:e.target.value})} placeholder="Mis. Jalan pagi"/>
     <div className="row" style={{flexWrap:'wrap'}}><select aria-label="Kategori" style={{margin:0,flex:1}} value={q.cat} onChange={e=>setQ({...q,cat:e.target.value})}>{[...Object.keys(REC),'Personal'].map(c=><option key={c}>{c}</option>)}</select><button className="btn p" disabled={busy}>Simpan</button><a className="mu" href="#new">Opsi lengkap</a></div></form>}
    {list.length>0&&<div style={{marginBottom:'.8rem'}}><div className="row mu" style={{marginBottom:4}}><span className="sp">{dn} dari {list.length} selesai</span><b>{pc}%</b></div><div className="bar" role="progressbar" aria-valuenow={pc} aria-valuemin="0" aria-valuemax="100"><i style={{width:pc+'%'}}/></div></div>}
    {list.length?list.map(h=><HabitCard key={h.id} h={h} d={t} comp={comp} setV={setV}/>):<div style={{textAlign:'center',padding:'1rem 0'}}><b>{habits.length?'Tidak ada kebiasaan terjadwal hari ini.':'Belum ada kebiasaan hari ini.'}</b><p className="mu">{habits.length?'Nikmati hari istirahatmu.':'Tambahkan kebiasaan pertamamu untuk mulai.'}</p></div>}</section>
   <section className="panel s2" data-motion-reveal><b>Progress minggu ini</b>{rate==null?<p className="mu">Data konsistensi akan muncul setelah kamu mulai menyelesaikan kebiasaan.</p>:<>
    <div className="wk" style={{margin:'.7rem 0'}}>{wk.map((x,i)=><div key={x.d}><span className="mu">{DN[i]}</span><div className={'wd '+x.s+(x.today?' cur':'')} role="img" aria-label={`${DN[i]}${x.today?' (hari ini)':''}: ${SL[x.s]}`}>{SY[x.s]}</div></div>)}</div>
    <div className="mu">Penyelesaian {rate}% · Terbaik {best} hari</div><div className="mu" style={{fontSize:'.8rem',marginTop:4}}>✓ selesai · • sebagian · × terlewat · garis putus akan datang · kosong tidak terjadwal</div></>}</section>
   <section className="panel s2 b"><div className="row"><span style={{color:'var(--ac)'}}><Icon n="flame" s={32}/></span><div className="sp"><b>{cur?'Kamu sedang dalam streak!':'Mulai streak pertamamu'}</b>
    <div className="mu">{cur?`${cur} hari berturut-turut. Pertahankan sampai besok.`:'Belum ada streak. Selesaikan satu kebiasaan hari ini.'}</div></div></div></section>
   <section className="panel s2 b" data-motion-reveal><div className="row"><b className="sp">Pencapaian</b><a className="mu" href="#achievements">Lihat semua →</a></div>
    {un.length?<div style={{display:'grid',gap:'.4rem',marginTop:'.6rem'}}>{un.map(a=><div key={a[1]} className="row"><span aria-hidden="true">{a[0]}</span><span className="sp">{a[1]}</span>{a[9]&&<span className="mu" style={{fontSize:'.8rem'}}>{new Date(a[9]+'T00:00:00Z').toLocaleDateString('id-ID',{day:'numeric',month:'short',timeZone:'UTC'})}</span>}</div>)}</div>:<p className="mu" style={{margin:'.5rem 0 0'}}>Belum ada pencapaian. Selesaikan kebiasaan secara konsisten untuk membuka pencapaian.</p>}{nx&&<div className="mu" style={{marginTop:'.6rem'}}>Berikutnya: {nx[1]} · {Math.min(nx[3],nx[4])}/{nx[4]}</div>}</section>
   <section className="panel s2 b"><div className="row"><b className="sp">Target aktif</b><a className="mu" href="#goals">Lihat semua →</a></div>
    {goalState.error?<p className="mu">Target belum dapat dimuat. Coba buka halaman Target.</p>:goalState.active.length?<><div className="mu" style={{margin:'.35rem 0 .45rem'}}>{goalState.activeCount} target berjalan</div>{goalState.active.map(g=><div className="row upcoming-row" key={g.id}><span className="sp">{g.name}</span><span className="mu">{g.target_date?new Date(g.target_date+'T00:00:00Z').toLocaleDateString('id-ID',{day:'numeric',month:'short',timeZone:'UTC'}):'Tanpa tenggat'}</span></div>)}</>:<p className="mu" style={{margin:'.5rem 0 0'}}>Belum ada target aktif. Tetapkan satu tujuan kecil untuk mulai.</p>}</section>
   <section className="panel s2 b"><div className="row"><b className="sp">Jadwal mendatang</b><a className="mu" href="#calendar">Buka kalender →</a></div>
    {upcoming.length?upcoming.map(({d,h})=><div className="row upcoming-row" key={h.id+'|'+d}><span className="sp">{h.icon} {h.name}</span><span className="mu">{new Date(d+'T00:00:00Z').toLocaleDateString('id-ID',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'})}</span></div>):<p className="mu" style={{margin:'.5rem 0 0'}}>Tidak ada jadwal dalam 7 hari ke depan.</p>}</section>
   <section className="panel s2 b"><div className="row"><b className="sp">Bagaimana harimu hari ini?</b><a className="mu" href="#reflect">Tulis lengkap →</a></div>
    <div className="row" style={{flexWrap:'wrap',marginTop:'.6rem'}} role="group" aria-label="Mood hari ini">{MO.map(([m,e,l])=><button key={m} className={'btn '+(sel===m?'p':'')} aria-pressed={sel===m} disabled={rs==='saving'} onClick={()=>mood(m)}>{e} {l}</button>)}</div>
    {sel&&<form onSubmit={saveNote} style={{marginTop:'.6rem'}}><label htmlFor="rn">Catatan singkat (opsional)</label><textarea id="rn" rows="2" maxLength={280} value={note} onChange={e=>setNote(e.target.value)}/>
     <div className="row"><button className="btn" disabled={rs==='saving'}>{rs==='saving'?'Menyimpan…':'Simpan catatan'}</button><span role="status" className={rs==='err'?'err':'mu'}>{rs==='saved'?'Tersimpan ✓':rs==='err'?'Gagal menyimpan. Coba lagi.':''}</span></div></form>}</section>
  </div></>;
}
export default function Home(p){return !p.habits.length&&p.onboard?<NewUser habits={p.habits} load={p.load} onSkip={p.onSkip}/>:<Dash {...p}/>}
