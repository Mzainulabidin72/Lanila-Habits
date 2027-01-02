import {useCallback,useEffect,useRef,useState,Fragment} from 'react';
import {sb,ok} from '../lib/supabase';
import {today,addD} from '../lib/habits';
import {gsap,MOTION} from '../lib/motion';
import {toast} from '../lib/theme';
import Icon from '../components/Icon';
import PageHeader from '../components/PageHeader';

const MOODS=[
 [1,'😞','Sangat buruk'],
 [2,'😕','Kurang baik'],
 [3,'🙂','Biasa saja'],
 [4,'😄','Baik'],
 [5,'🤩','Sangat baik'],
];
const QUESTIONS=[
 'Apa satu hal yang kamu syukuri hari ini?',
 'Apa yang kamu pelajari dari tantangan hari ini?',
 'Apa pencapaian kecil yang patut kamu hargai?',
 'Apa satu hal yang ingin kamu lakukan lebih baik besok?',
 'Siapa atau apa yang membuat harimu terasa lebih ringan?',
 'Kebiasaan mana yang paling terasa manfaatnya hari ini?',
];
const MESSAGES=[
 'Perubahan besar tumbuh dari langkah-langkah kecil yang kamu sadari.',
 'Tidak semua hari harus produktif. Mengenali dirimu sendiri sudah merupakan kemajuan.',
 'Hari yang biasa pun layak dicatat. Pelan-pelan tetap bergerak maju.',
 'Menulis membantu pikiran lebih tenang. Cukup beberapa kalimat sudah berarti.',
 'Kamu tidak perlu sempurna, cukup jujur pada diri sendiri.',
];
const fd=d=>new Date(d+'T00:00:00Z').toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
const fs=d=>new Date(d+'T00:00:00Z').toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const lab=m=>MOODS.find(x=>x[0]===m)||[0,'–','–'];
const fieldLimit=2000;

function TextJournal({id,label,description,placeholder,value,onChange,optional=false}){
 const textarea=useRef(null);
 useEffect(()=>{
  const el=textarea.current;if(!el)return;
  el.style.height='auto';el.style.height=Math.min(el.scrollHeight,320)+'px';
 },[value]);
 return <div className="reflection-field">
  <div className="reflection-field-heading">
   <label htmlFor={id}>{label}{optional&&<span>Opsional</span>}</label>
   {description&&<p>{description}</p>}
  </div>
  <textarea ref={textarea} id={id} rows={4} maxLength={fieldLimit} placeholder={placeholder} value={value} onChange={onChange}/>
  <div className="reflection-counter" aria-live="off">{value.length.toLocaleString('id-ID')} / {fieldLimit.toLocaleString('id-ID')}</div>
 </div>;
}

function Form({entry,date,t,user,onSaved,onCancel}){
 const draftKey=`lanila-reflection-draft:${user.id}:${date}`;
 const [mood,setMood]=useState(entry?.mood||null);
 const [went,setWent]=useState(entry?.went_well||'');
 const [improvement,setImprovement]=useState(entry?.improvement||'');
 const [notes,setNotes]=useState(entry?.notes||'');
 const [err,setErr]=useState('');
 const [busy,setBusy]=useState(false);
 const [saved,setSaved]=useState(false);
 const successRef=useRef(null);
 useEffect(()=>{
  if(entry)return;
  try{
   const draft=JSON.parse(sessionStorage.getItem(draftKey)||'null');
   if(draft){setMood(draft.mood||null);setWent(draft.went||'');setImprovement(draft.improvement||'');setNotes(draft.notes||'');}
  }catch{}
 },[draftKey,entry]);
 useEffect(()=>{
  if(entry)return;
  try{sessionStorage.setItem(draftKey,JSON.stringify({mood,went,improvement,notes}));}catch{}
 },[draftKey,entry,mood,went,improvement,notes]);
 useEffect(()=>{
  if(!saved)return;
  const media=gsap.matchMedia();
  media.add('(prefers-reduced-motion: no-preference)',()=>{
   const ctx=gsap.context(()=>gsap.fromTo(successRef.current,{scale:.94,autoAlpha:0},{scale:1,autoAlpha:1,duration:MOTION.entrance,ease:MOTION.ease}),successRef);
   return()=>ctx.revert();
  });
  return()=>media.revert();
 },[saved]);
 const save=async e=>{
  e.preventDefault();
  if(busy)return;
  setErr('');setSaved(false);
  if(!mood){setErr('Pilih suasana hatimu terlebih dahulu.');return;}
  setBusy(true);
  try{
   await ok(sb.from('lh_reflections').upsert({
    user_id:user.id,date,mood,went_well:went.trim(),improvement:improvement.trim(),notes:notes.trim(),
   },{onConflict:'user_id,date'}));
   try{sessionStorage.removeItem(draftKey);}catch{}
   await onSaved(entry?'Refleksi diperbarui':'Refleksi tersimpan');
   setSaved(true);
  }catch(x){setErr(x.message||'Refleksi belum berhasil disimpan. Silakan coba lagi.');}
  finally{setBusy(false);}
 };
 return <form className="reflection-editor panel" onSubmit={save} noValidate>
  <div className="reflection-editor-head">
   <div>
    <span className="reflection-eyebrow">Jurnal hari ini</span>
    <h2>{date===t?'Bagaimana harimu?':'Mengedit refleksi '+fs(date)}</h2>
    <p>Luangkan waktu sejenak. Tidak perlu panjang atau sempurna.</p>
   </div>
   {date!==t&&<button type="button" className="btn reflection-cancel" onClick={onCancel}>Batal edit</button>}
  </div>
  <div className="reflection-mood-block">
   <div className="reflection-section-label">Pilih suasana hatimu</div>
   <div className="mood-grid" role="radiogroup" aria-label="Suasana hati">
    {MOODS.map(([v,emoji,label])=>(
     <button key={v} type="button" role="radio" aria-checked={mood===v} className={'mood-card'+(mood===v?' on':'')} onClick={()=>setMood(v)}>
      <span className="mood-emoji" aria-hidden="true">{emoji}</span>
      <span>{label}</span>
      <i aria-hidden="true"><Icon n="check" s={12}/></i>
     </button>
    ))}
   </div>
  </div>
  <TextJournal id="reflection-went" label="Apa yang berjalan baik?" description="Catat hal-hal positif yang terjadi hari ini, sekecil apa pun." placeholder="Apa hal baik yang terjadi hari ini?" value={went} onChange={e=>setWent(e.target.value)}/>
  <TextJournal id="reflection-improvement" label="Apa yang bisa diperbaiki besok?" description="Kenali tantangan hari ini dan tentukan langkah kecil untuk menjadi lebih baik." placeholder="Apa yang ingin kamu lakukan lebih baik besok?" value={improvement} onChange={e=>setImprovement(e.target.value)}/>
  <TextJournal id="reflection-notes" label="Catatan tambahan" description="Ruang kecil untuk pikiran, ide, atau hal lain yang ingin kamu ingat." placeholder="Tuliskan pikiran, ide, atau hal lain yang ingin kamu ingat..." value={notes} onChange={e=>setNotes(e.target.value)} optional/>
  {err&&<div className="reflection-error" role="alert"><Icon n="bell" s={16}/>{err}</div>}
  {saved&&<div ref={successRef} className="reflection-success" role="status"><Icon n="checkc" s={18}/>Refleksi berhasil disimpan.</div>}
  <button className="btn p reflection-save" disabled={busy||!mood} aria-busy={busy}>
   {busy?<><span className="reflection-spinner"/>Menyimpan…</>:<><Icon n={entry?'check':'pen'} s={18}/>{entry?'Perbarui Refleksi':'Simpan Refleksi'}</>}
  </button>
 </form>;
}

export default function Reflect({user,load}){
 const t=today();
 const [all,setAll]=useState(null);
 const [err,setErr]=useState('');
 const [date,setDate]=useState(t);
 const [qi,setQi]=useState(()=>new Date().getDate()%QUESTIONS.length);
 const [q,setQ]=useState('');
 const [lim,setLim]=useState(10);
 const [open,setOpen]=useState(null);
 const [questionKey,setQuestionKey]=useState(0);
 const questionRef=useRef(null);
 const fetchAll=useCallback(async()=>{
  try{setAll(await ok(sb.from('lh_reflections').select('*').order('date',{ascending:false}).limit(1000)));setErr('');}
  catch{setAll([]);setErr('Riwayat refleksi gagal dimuat. Coba muat ulang halaman.');}
 },[]);
 useEffect(()=>{fetchAll();},[fetchAll]);
 const list=all||[];
 const entry=list.find(r=>r.date===date);
 const has=new Set(list.map(r=>r.date));
 let streak=0,d=has.has(t)?t:addD(t,-1);
 while(has.has(d)){streak++;d=addD(d,-1);}
 const shown=list.filter(r=>!q.trim()||(r.went_well+' '+r.improvement+' '+(r.notes||'')+' '+fd(r.date)).toLowerCase().includes(q.trim().toLowerCase()));
 const changeQuestion=()=>{
  const next=(qi+1+Math.floor(Math.random()*(QUESTIONS.length-1)))%QUESTIONS.length;
  setQi(next);setQuestionKey(k=>k+1);
  const media=gsap.matchMedia();
  media.add('(prefers-reduced-motion: no-preference)',()=>{
   const ctx=gsap.context(()=>gsap.fromTo(questionRef.current,{autoAlpha:0,y:MOTION.distance},{autoAlpha:1,y:0,duration:MOTION.entrance,ease:MOTION.ease}),questionRef);
   return()=>ctx.revert();
  });
  setTimeout(()=>media.revert(),500);
 };
 const del=async r=>{
  if(!confirm('Hapus refleksi tanggal '+fs(r.date)+'? Tindakan ini tidak dapat dibatalkan.'))return;
  try{
   await ok(sb.from('lh_reflections').delete().eq('id',r.id));
   if(date===r.date)setDate(t);
   await fetchAll();await load();toast('Refleksi dihapus');
  }catch(e){toast(e.message||'Refleksi gagal dihapus.');}
 };
 return <div className="rfp">
  <PageHeader
   title="Refleksi Harian"
   description="Luangkan waktu sejenak untuk memahami perjalanan dan perkembangan dirimu."
   action={<div className="reflection-header-status">
    <span className="reflection-date"><Icon n="calendar" s={17}/>{fd(t)}</span>
    <span className={'reflection-status '+(has.has(t)?'complete':'pending')}>
     <Icon n={has.has(t)?'checkc':'pen'} s={15}/>
     {has.has(t)?'Refleksi hari ini tersimpan':'Belum ada refleksi hari ini'}
    </span>
   </div>}
  />
  {err&&<div className="reflection-load-error" role="alert">{err}</div>}
  <div className="reflection-layout">
   {all===null?<div className="panel reflection-loading" aria-busy="true"/>:
    <Form key={date+(entry?'e':'n')} entry={entry} date={date} t={t} user={user} onCancel={()=>setDate(t)} onSaved={async m=>{await fetchAll();await load();toast(m);if(date!==t)setDate(t);}}/>}
   <aside className="reflection-companion">
    <section className="reflection-companion-card">
     <div className="reflection-side-heading"><span className="reflection-side-icon"><Icon n="chart" s={18}/></span><div><b>Ringkasan refleksimu</b><p>Perjalanan kecilmu selama ini</p></div></div>
     <div className="reflection-metrics">
      <div><span className="reflection-metric-icon"><Icon n="pen" s={16}/></span><strong>{list.length}</strong><b>Total refleksi</b><small>Catatan yang telah disimpan</small></div>
      <div><span className="reflection-metric-icon"><Icon n="flame" s={16}/></span><strong>{streak}</strong><b>Streak saat ini</b><small>{streak===1?'hari berurutan':'hari berurutan'}</small></div>
      <div><span className="reflection-metric-icon"><Icon n="clock" s={16}/></span><strong>{list[0]?fs(list[0].date):'–'}</strong><b>Refleksi terakhir</b><small>{list[0]?'Tanggal tercatat':'Belum ada data'}</small></div>
     </div>
    </section>
    <section className="reflection-question-card">
     <div className="reflection-question-art"><Icon n="bulb" s={22}/></div>
     <span className="reflection-eyebrow">Pertanyaan inspiratif</span>
     <blockquote key={questionKey} ref={questionRef}>{QUESTIONS[qi]}</blockquote>
     <button type="button" className="reflection-text-button" onClick={changeQuestion}><span>Ganti pertanyaan</span><span aria-hidden="true">↻</span></button>
    </section>
    <section className="reflection-message-card">
     <span className="reflection-message-mark">“</span>
     <b>Pesan untukmu</b>
     <p>{MESSAGES[new Date().getDate()%MESSAGES.length]}</p>
    </section>
   </aside>
  </div>
  <section className="reflection-history panel">
   <div className="reflection-history-heading">
    <div><span className="reflection-eyebrow">Kenangan pertumbuhanmu</span><h2>Perjalanan Refleksimu</h2><p className="mu">Lihat kembali momen, pelajaran, dan langkah kecil yang telah kamu ambil.</p></div>
    <input type="search" aria-label="Cari refleksi" placeholder="Cari refleksi…" value={q} onChange={e=>{setQ(e.target.value);setLim(10);}}/>
   </div>
   {all===null?<p className="mu" aria-busy="true">Memuat…</p>:!list.length?
    <div className="reflection-empty"><span><Icon n="pen" s={28}/></span><b>Belum ada refleksi</b><p>Tulis refleksi pertamamu di atas. Beberapa kalimat sudah cukup untuk memulai.</p></div>:
    !shown.length?<div className="reflection-empty"><b>Tidak ada refleksi yang cocok</b><p>Coba kata kunci lain untuk menemukan catatanmu.</p></div>:
    <div className="reflection-timeline">
     {shown.slice(0,lim).map((r,index)=>{
      const [,emoji,label]=lab(r.mood),summary=r.went_well||r.improvement||r.notes;
      const month=r.date.slice(0,7),prev=index?shown[index-1].date.slice(0,7):null;
      return <Fragment key={r.id}>
       {month!==prev&&<h3 className="reflection-month">{new Date(r.date+'T00:00:00Z').toLocaleDateString('id-ID',{month:'long',year:'numeric',timeZone:'UTC'})}</h3>}
       <article className="reflection-history-item">
        <span className="reflection-history-mood" role="img" aria-label={'Suasana hati: '+label}>{emoji}</span>
        <div className="reflection-history-content">
         <div className="reflection-history-meta"><b>{fd(r.date)}</b><span>{label}</span></div>
         <p className={open===r.id?'':'clamp'}>{open===r.id?null:(summary||'Tanpa catatan.')}</p>
         {open===r.id&&<div className="reflection-detail">
          <div><span>Yang berjalan baik</span><p>{r.went_well||'–'}</p></div>
          <div><span>Yang bisa diperbaiki besok</span><p>{r.improvement||'–'}</p></div>
          {r.notes&&<div><span>Catatan tambahan</span><p>{r.notes}</p></div>}
         </div>}
        </div>
        <div className="reflection-history-actions">
         <button className="btn" aria-expanded={open===r.id} onClick={()=>setOpen(open===r.id?null:r.id)}>{open===r.id?'Tutup':'Lihat detail'}</button>
         <button className="btn" onClick={()=>{setDate(r.date);window.scrollTo({top:0,behavior:'smooth'});}}>Edit</button>
         <button className="btn reflection-delete" onClick={()=>del(r)}>Hapus</button>
        </div>
       </article>
      </Fragment>;
     })}
     {shown.length>lim&&<button className="btn reflection-load-more" onClick={()=>setLim(lim+10)}>Muat lebih banyak</button>}
    </div>}
  </section>
 </div>;
}
