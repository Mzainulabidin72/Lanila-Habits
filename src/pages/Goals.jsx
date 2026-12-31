import {useCallback,useEffect,useMemo,useState} from 'react';
import {sb,ok} from '../lib/supabase';
import {today,addD,sched,st} from '../lib/habits';
import {achievements,queueAchievementUnlocks} from '../lib/achievements';
import {toast} from '../lib/theme';
import Icon from '../components/Icon';
import PageHeader from '../components/PageHeader';

const CATEGORIES=['Kesehatan','Produktivitas','Belajar','Kebugaran','Spiritual','Keuangan','Tidur','Personal'];
const PRIORITIES={high:'Tinggi',medium:'Sedang',low:'Rendah'};
const STATUS_ORDER=['Belum dimulai','Berjalan','Hampir tercapai','Tercapai','Terlambat'];
const STATUS_CLASS={'Belum dimulai':'idle',Berjalan:'run','Hampir tercapai':'near',Tercapai:'ok',Terlambat:'late'};
const norm=s=>(s||'').trim().toLowerCase();
const fmt=d=>d?new Date(d+'T00:00:00Z').toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}):'Belum ditetapkan';
const daysFrom=t=>Math.round((new Date(t+'T00:00:00Z')-new Date(today()+'T00:00:00Z'))/86400000);

function calc(goal,ids,habits,comp){
 const t=today(),hs=habits.filter(h=>ids.includes(h.id)),end=goal.target_date&&goal.target_date<t?goal.target_date:t;
 let mode,cur=0,pct=0,scheduled=0,doneScheduled=0;
 if(hs.length){
  if(goal.target_value&&goal.unit&&hs.every(h=>norm(h.unit)===norm(goal.unit))){
   mode='qty';
   const set=new Set(hs.map(h=>String(h.id)));
   for(const key in comp){const[i,d]=key.split('|');if(set.has(i)&&d>=goal.start_date&&d<=end)cur+=comp[key]}
   pct=goal.target_value?Math.min(100,Math.round(cur/goal.target_value*100)):0;
  }else{
   mode='cons';
   hs.forEach(h=>{
    for(let d=goal.start_date>h.start_date?goal.start_date:h.start_date;d<=end;d=addD(d,1)){
     if(!sched(h,d))continue;
     const complete=st(comp,h,d)==='done';
     if(d===t&&!complete)continue;
     scheduled++;
     if(complete)doneScheduled++;
    }
   });
   pct=scheduled?Math.round(doneScheduled/scheduled*100):0;
  }
 }else{
  mode='manual';
  cur=goal.current_value||0;
  pct=Math.min(100,Math.round(goal.target_value?cur/goal.target_value*100:cur));
 }
 const done=goal.status==='completed'||(mode!=='cons'&&pct>=100);
 const overdue=!done&&goal.target_date&&goal.target_date<t;
 const label=done?'Tercapai':overdue?'Terlambat':pct>=75?'Hampir tercapai':pct>0?'Berjalan':'Belum dimulai';
 return{mode,cur,pct,hs,done,overdue,lost:ids.length>0&&!hs.length,label};
}

function Modal({children,onClose,label='Dialog'}){
 useEffect(()=>{
  const previous=document.activeElement;
  const onKey=e=>{if(e.key==='Escape')onClose()};
  document.addEventListener('keydown',onKey);
  const body=document.body;
  const overflow=body.style.overflow;
  body.style.overflow='hidden';
  previous?.blur();
  requestAnimationFrame(()=>document.querySelector('.goal-modal')?.querySelector('button,input,select,textarea')?.focus());
  return()=>{document.removeEventListener('keydown',onKey);body.style.overflow=overflow;previous?.focus()};
 },[onClose]);
 return <div className="goal-modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}>
  <section className="goal-modal" role="dialog" aria-modal="true" aria-label={label}>{children}</section>
 </div>;
}

function GoalForm({goal,habits,links,onClose,onSaved}){
 const [form,setForm]=useState({
  name:goal?.name||'',description:goal?.description||'',category:goal?.category||'Personal',
  priority:goal?.priority||'medium',start_date:goal?.start_date||today(),target_date:goal?.target_date||'',
  target_value:goal?.target_value?String(goal.target_value):'',unit:goal?.unit||'',ids:links
 });
 const [error,setError]=useState(''),[busy,setBusy]=useState(false);
 const update=k=>e=>setForm(v=>({...v,[k]:e.target.value}));
 const toggle=id=>setForm(v=>({...v,ids:v.ids.includes(id)?v.ids.filter(x=>x!==id):[...v.ids,id]}));
 const save=async e=>{
  e.preventDefault();
  if(busy)return;
  setError('');
  if(!form.name.trim())return setError('Nama target wajib diisi.');
  if(!form.start_date)return setError('Tanggal mulai wajib diisi.');
  if(form.target_date&&form.target_date<form.start_date)return setError('Tenggat tidak boleh sebelum tanggal mulai.');
  if(form.target_value&&!(+form.target_value>0))return setError('Target angka harus lebih besar dari 0.');
  const body={
   name:form.name.trim(),description:form.description.trim(),category:form.category,priority:form.priority,
   start_date:form.start_date,target_date:form.target_date||null,
   target_value:form.target_value?+form.target_value:null,unit:form.unit.trim()
  };
  setBusy(true);
  try{
   let id=goal?.id;
   if(goal)await ok(sb.from('lh_goals').update(body).eq('id',id));
   else id=(await ok(sb.from('lh_goals').insert(body).select('id').single())).id;
   const add=form.ids.filter(x=>!links.includes(x)),remove=links.filter(x=>!form.ids.includes(x));
   if(remove.length)await ok(sb.from('lh_goal_habits').delete().eq('goal_id',id).in('habit_id',remove));
   if(add.length)await ok(sb.from('lh_goal_habits').insert(add.map(habit_id=>({goal_id:id,habit_id}))));
   await onSaved(goal?'Target diperbarui':'Target dibuat');
  }catch(x){setError(x.message||'Target gagal disimpan. Coba lagi.');setBusy(false)}
 };
 return <Modal onClose={onClose} label={goal?'Edit target':'Buat target'}>
  <form onSubmit={save} noValidate>
   <div className="goal-modal-head">
    <div><span className="goal-eyebrow">Rencana pencapaian</span><h2>{goal?'Edit target':'Buat target baru'}</h2><p className="mu">Buat tujuan yang jelas dan ukur langkah kecil menuju pencapaian.</p></div>
    <button type="button" className="goal-icon-button" onClick={onClose} aria-label="Tutup"><span aria-hidden="true">×</span></button>
   </div>
   <div className="goal-form-grid">
    <div className="goal-field goal-field-wide"><label htmlFor="goal-name">Nama target <span>*</span></label><input id="goal-name" maxLength={80} value={form.name} onChange={update('name')} placeholder="Contoh: Membaca 12 buku" aria-describedby="goal-name-help"/><small id="goal-name-help">Gunakan nama singkat yang mudah dikenali.</small></div>
    <div className="goal-field goal-field-wide"><label htmlFor="goal-description">Deskripsi</label><textarea id="goal-description" rows="3" maxLength={500} value={form.description} onChange={update('description')} placeholder="Apa arti pencapaian ini bagimu?"/></div>
    <div className="goal-field"><label htmlFor="goal-category">Kategori</label><select id="goal-category" value={form.category} onChange={update('category')}>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select></div>
    <div className="goal-field"><label htmlFor="goal-priority">Prioritas</label><select id="goal-priority" value={form.priority} onChange={update('priority')}>{Object.entries(PRIORITIES).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></div>
    <div className="goal-field"><label htmlFor="goal-start">Tanggal mulai <span>*</span></label><input id="goal-start" type="date" value={form.start_date} onChange={update('start_date')}/></div>
    <div className="goal-field"><label htmlFor="goal-deadline">Tenggat</label><input id="goal-deadline" type="date" min={form.start_date} value={form.target_date} onChange={update('target_date')}/></div>
    <div className="goal-field"><label htmlFor="goal-value">Target angka</label><input id="goal-value" type="number" min="0" step="any" value={form.target_value} onChange={update('target_value')} placeholder="Opsional"/></div>
    <div className="goal-field"><label htmlFor="goal-unit">Satuan</label><input id="goal-unit" maxLength={20} value={form.unit} onChange={update('unit')} placeholder="mis. buku, km, halaman"/></div>
   </div>
   <fieldset className="goal-habits"><legend>Kebiasaan terkait <span>(opsional)</span></legend><p className="mu">Pilih kebiasaan yang mendukung target ini. Progress dapat dihitung otomatis dari catatan kebiasaan.</p>
    {habits.length?<div className="goal-habit-options">{habits.map(h=><label key={h.id} className={form.ids.includes(h.id)?'selected':''}><input type="checkbox" checked={form.ids.includes(h.id)} onChange={()=>toggle(h.id)}/><span>{h.icon||'•'} {h.name}</span>{h.unit&&<small>{h.unit}</small>}</label>)}</div>:<div className="goal-habit-empty">Belum ada kebiasaan aktif. Target tetap dapat diisi manual.</div>}
   </fieldset>
   {error&&<div className="goal-form-error" role="alert">{error}</div>}
   <div className="goal-modal-actions"><button type="button" className="btn" onClick={onClose}>Batal</button><button className="btn p" disabled={busy}>{busy?'Menyimpan…':goal?'Simpan perubahan':'Buat target'}</button></div>
  </form>
 </Modal>;
}

function DetailModal({goal,calcData,links,onClose,onEdit,onUpdate,onComplete,onReopen}){
 const [value,setValue]=useState(goal.current_value||0),[busy,setBusy]=useState(false);
 const update=async e=>{
  e.preventDefault();
  if(!(+value>=0))return toast('Nilai progres tidak valid.');
  setBusy(true);
  try{await onUpdate(+value);toast('Progres diperbarui')}catch(x){toast(x.message)}finally{setBusy(false)}
 };
 return <Modal onClose={onClose} label={'Detail '+goal.name}>
  <div className="goal-modal-head">
   <div><span className="goal-eyebrow">{goal.category} · Prioritas {PRIORITIES[goal.priority]}</span><h2>{goal.name}</h2>{goal.description&&<p className="mu">{goal.description}</p>}</div>
   <button type="button" className="goal-icon-button" onClick={onClose} aria-label="Tutup"><span aria-hidden="true">×</span></button>
  </div>
  <div className="goal-detail-status"><span className={'bdg '+STATUS_CLASS[calcData.label]}>{calcData.label}</span><span>{fmt(goal.target_date)}</span></div>
  <div className="goal-detail-progress">
   <div className="goal-ring" style={{'--progress':`${calcData.pct}%`}}><div><strong>{calcData.pct}%</strong><small>tercapai</small></div></div>
   <div><span className="mu">Progres saat ini</span><h3>{calcData.mode==='qty'?`${+calcData.cur.toFixed(1)} / ${goal.target_value} ${goal.unit||''}`:calcData.mode==='cons'?`${calcData.pct}% konsistensi`:goal.target_value?`${calcData.cur} / ${goal.target_value} ${goal.unit||''}`:`${calcData.pct}%`}</h3><p className="mu">{calcData.mode==='qty'?'Dihitung dari catatan kebiasaan terkait':calcData.mode==='cons'?'Dihitung dari hari terjadwal kebiasaan terkait':'Diisi manual'}</p></div>
  </div>
  <div className="goal-detail-grid">
   <div><span className="mu">Mulai</span><b>{fmt(goal.start_date)}</b></div><div><span className="mu">Tenggat</span><b>{fmt(goal.target_date)}</b></div>
   <div><span className="mu">Dibuat</span><b>{fmt(goal.created_at?.slice(0,10))}</b></div><div><span className="mu">Tercapai</span><b>{goal.completed_at?fmt(goal.completed_at.slice(0,10)):'Belum'}</b></div>
  </div>
  <div className="goal-related"><h3>Kebiasaan terkait</h3>{calcData.hs.length?<div>{calcData.hs.map(h=><span key={h.id}>{h.icon||'•'} {h.name}</span>)}</div>:<p className="mu">Tidak ada kebiasaan terkait.</p>}</div>
  {calcData.mode==='manual'&&!calcData.done&&<form className="goal-progress-form" onSubmit={update}><div><label htmlFor="goal-progress-value">Perbarui progres {goal.target_value?`(${goal.unit||'angka'})`:'(%)'}</label><input id="goal-progress-value" type="number" min="0" step="any" value={value} onChange={e=>setValue(e.target.value)}/></div><button className="btn p" disabled={busy}>{busy?'Menyimpan…':'Simpan progres'}</button></form>}
  {goal.status==='completed'?<button className="btn" onClick={onReopen}>Buka kembali target</button>:<button className="btn p" onClick={onComplete}>Tandai tercapai</button>}
  <button className="btn" onClick={onEdit}>Edit target</button>
 </Modal>;
}

export default function Goals({user,habits,comp}){
 const [goals,setGoals]=useState(null),[links,setLinks]=useState([]),[error,setError]=useState('');
 const [form,setForm]=useState(null),[detail,setDetail]=useState(null),[search,setSearch]=useState('');
 const [status,setStatus]=useState('all'),[category,setCategory]=useState('all'),[priority,setPriority]=useState('all'),[sort,setSort]=useState('deadline');
 const load=useCallback(async()=>{
  try{
   const [g,h]=await Promise.all([ok(sb.from('lh_goals').select('*').order('id',{ascending:false})),ok(sb.from('lh_goal_habits').select('goal_id,habit_id'))]);
   setGoals(g);setLinks(h);setError('');
  }catch{setGoals([]);setError('Data target gagal dimuat. Pastikan migration target sudah tersedia.')}
 },[]);
 useEffect(()=>{load()},[load]);
 const act=async(fn,msg)=>{try{await fn();await load();if(msg)toast(msg)}catch(e){toast(e.message)}};
 const complete=async goal=>{
  const before=achievements(habits,comp,(goals||[]).filter(x=>x.status==='completed').length);
  try{
   await ok(sb.from('lh_goals').update({status:'completed',completed_at:new Date().toISOString()}).eq('id',goal.id));
   const after=achievements(habits,comp,(goals||[]).filter(x=>x.status==='completed').length+1),fresh=queueAchievementUnlocks(before,after,user.id);
   await load();setDetail(null);
   toast(fresh.length?`Target tercapai · ${fresh.map(a=>a[1]).join(', ')} · +${fresh.reduce((n,a)=>n+a[6],0)} XP`:'Target ditandai tercapai');
  }catch(e){toast(e.message)}
 };
 const linksOf=id=>links.filter(r=>r.goal_id===id).map(r=>r.habit_id);
 const rows=useMemo(()=> (goals||[]).map(goal=>({goal,calc:calc(goal,linksOf(goal.id),habits,comp)})),[goals,links,habits,comp]);
 const active=rows.filter(r=>!r.calc.done),completed=rows.filter(r=>r.calc.done),overdue=rows.filter(r=>r.calc.overdue);
 const average=rows.length?Math.round(rows.reduce((n,r)=>n+r.calc.pct,0)/rows.length):0;
 const activeAverage=active.length?Math.round(active.reduce((n,r)=>n+r.calc.pct,0)/active.length):0;
 const upcoming=[...active].filter(r=>r.goal.target_date&&r.goal.target_date>=today()).sort((a,b)=>a.goal.target_date.localeCompare(b.goal.target_date)).slice(0,4);
 const filtered=rows.filter(({goal,calc:c})=>{
  const searchMatch=goal.name.toLowerCase().includes(search.trim().toLowerCase());
  const statusMatch=status==='all'||(status==='active'?!c.done:status==='completed'?c.done:status==='overdue'?c.overdue:c.label===status);
  return searchMatch&&statusMatch&&(category==='all'||goal.category===category)&&(priority==='all'||goal.priority===priority);
 }).sort((a,b)=>{
  if(sort==='progress')return b.calc.pct-a.calc.pct;
  if(sort==='new')return b.goal.id-a.goal.id;
  if(sort==='priority')return ({high:0,medium:1,low:2}[a.goal.priority]??3)-({high:0,medium:1,low:2}[b.goal.priority]??3);
  return (a.goal.target_date||'9999').localeCompare(b.goal.target_date||'9999');
 });
 const reset=()=>{setSearch('');setStatus('all');setCategory('all');setPriority('all');setSort('deadline')};
 const openDetail=row=>setDetail(row);
 const closeForm=()=>setForm(null);
 const closeDetail=()=>setDetail(null);
 const detailRow=detail&&rows.find(r=>r.goal.id===detail.goal.id);

 return <>
  <div className="goal-page">
   <div className="goal-hero">
    <PageHeader title="Target Saya" description="Tetapkan tujuan, pantau progres, dan wujudkan perubahan kecil secara konsisten." action={<button className="btn p goal-primary" onClick={()=>setForm('new')}><Icon n="plus" s={18}/>Buat Target</button>}/>
    <div className="goal-motivator"><span>✦</span><p><b>Konsistensi adalah kemenangan.</b> Satu langkah kecil hari ini lebih berarti daripada rencana besar yang ditunda.</p></div>
   </div>
   <section className="goal-stat-grid" data-motion-reveal aria-label="Ringkasan target">
    <article className="goal-stat-card goal-stat-active"><div className="goal-stat-icon"><Icon n="target" s={22}/></div><span className="goal-stat-label">Target Aktif</span><strong>{goals===null?'…':active.length}</strong><p>Target yang masih menunggu pencapaian</p><i/></article>
    <article className="goal-stat-card goal-stat-complete"><div className="goal-stat-icon"><Icon n="award" s={22}/></div><span className="goal-stat-label">Target Tercapai</span><strong>{goals===null?'…':completed.length}</strong><p>Pencapaian yang sudah dirayakan</p><i/></article>
    <article className="goal-stat-card goal-stat-progress"><div className="goal-stat-icon"><Icon n="chart" s={22}/></div><span className="goal-stat-label">Progres Rata-rata</span><strong>{goals===null?'…':average+'%'}</strong><p>Seluruh target pengguna</p><div className="goal-mini-progress"><i style={{width:average+'%'}}/></div></article>
   </section>
   {error&&<div className="panel err" role="alert">{error}</div>}
   {goals===null?<div className="goal-loading" aria-busy="true">{[1,2,3].map(i=><div key={i}/>)}</div>:goals.length>0&&<>
    <section className="goal-overview" data-motion-reveal>
     <div className="goal-overview-main"><div className="goal-section-heading"><div><span className="goal-eyebrow">Arah pencapaian</span><h2>Progres target</h2></div><span className="goal-overview-pill">{active.length} aktif</span></div>
      <div className="goal-overview-progress"><div className="goal-ring goal-ring-large" style={{'--progress':`${average}%`}}><div><strong>{average}%</strong><small>rata-rata</small></div></div><div><span className="mu">Progress keseluruhan</span><b>{activeAverage}% pada target aktif</b><div className="goal-overview-breakdown"><span><i className="complete"/>{completed.length} tercapai</span><span><i className="active"/>{active.length} aktif</span><span><i className="late"/>{overdue.length} terlambat</span></div></div></div>
     </div>
     <div className="goal-overview-distribution"><div className="goal-section-heading"><div><span className="goal-eyebrow">Distribusi</span><h2>Status target</h2></div></div><div className="goal-distribution">
      {STATUS_ORDER.map(s=>{const n=s==='Terlambat'?overdue.length:rows.filter(r=>r.calc.label===s).length;return <div key={s}><span><i className={STATUS_CLASS[s]}/>{s}</span><b>{n}</b><div className="goal-distribution-track"><i className={STATUS_CLASS[s]} style={{width:(rows.length?n/rows.length*100:0)+'%'}}/></div></div>})}
     </div></div>
     <div className="goal-upcoming"><div className="goal-section-heading"><div><span className="goal-eyebrow">Jangan lewatkan</span><h2>Tenggat mendatang</h2></div></div>
      {upcoming.length?upcoming.map(({goal,calc:c})=><button key={goal.id} onClick={()=>openDetail({goal,calc:c})}><span><b>{goal.name}</b><small>{fmt(goal.target_date)} · {daysFrom(goal.target_date)===0?'Hari ini':`${daysFrom(goal.target_date)} hari lagi`}</small></span><i><Icon n="calendar" s={18}/></i></button>):<p className="mu">Tidak ada tenggat mendatang.</p>}
     </div>
    </section>
   </>}
   {goals&&goals.length>0&&<section className="goal-manager">
    <div className="goal-section-heading goal-list-heading"><div><span className="goal-eyebrow">Kelola perjalananmu</span><h2>Daftar target</h2></div><span className="goal-count">{filtered.length} dari {goals.length} target</span></div>
    <div className="goal-toolbar">
     <div className="goal-search"><Icon n="target" s={17}/><input type="search" aria-label="Cari target" placeholder="Cari nama target…" value={search} onChange={e=>setSearch(e.target.value)}/></div>
     <select aria-label="Status target" value={status} onChange={e=>setStatus(e.target.value)}><option value="all">Semua status</option><option value="active">Target aktif</option><option value="completed">Target tercapai</option><option value="overdue">Target terlambat</option>{STATUS_ORDER.map(s=><option key={s} value={s}>{s}</option>)}</select>
     <select aria-label="Kategori target" value={category} onChange={e=>setCategory(e.target.value)}><option value="all">Semua kategori</option>{[...new Set(goals.map(g=>g.category))].map(c=><option key={c}>{c}</option>)}</select>
     <select aria-label="Prioritas target" value={priority} onChange={e=>setPriority(e.target.value)}><option value="all">Semua prioritas</option>{Object.entries(PRIORITIES).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
     <select aria-label="Urutkan target" value={sort} onChange={e=>setSort(e.target.value)}><option value="deadline">Tenggat terdekat</option><option value="progress">Progres tertinggi</option><option value="new">Target terbaru</option><option value="priority">Prioritas tertinggi</option></select>
    </div>
    {filtered.length?<div className="ggrid">{filtered.map(({goal,calc:c})=>{
     const deadlineDistance=goal.target_date?daysFrom(goal.target_date):null;
     return <article key={goal.id} className={'goal-card goal-card-'+STATUS_CLASS[c.label]} data-motion-reveal>
      <div className="goal-card-top"><span className={'goal-status bdg '+STATUS_CLASS[c.label]}><i/>{c.label}</span><span className="goal-category">{goal.category}</span></div>
      <h3>{goal.name}</h3>{goal.description&&<p className="goal-description">{goal.description}</p>}
      <div className="goal-card-meta"><span><Icon n="clock" s={15}/>{fmt(goal.target_date)}</span>{deadlineDistance!==null&&<small className={deadlineDistance<0?'late':''}>{deadlineDistance<0?`${Math.abs(deadlineDistance)} hari terlambat`:deadlineDistance===0?'Hari ini':`${deadlineDistance} hari lagi`}</small>}</div>
      <div className="goal-card-progress"><div><span>{c.mode==='qty'?`${+c.cur.toFixed(1)} / ${goal.target_value} ${goal.unit||''}`:c.mode==='cons'?'Konsistensi kebiasaan':goal.target_value?`${c.cur} / ${goal.target_value} ${goal.unit||''}`:'Progres manual'}</span><b>{c.pct}%</b></div><div className="bar" role="progressbar" aria-label={'Progres '+goal.name} aria-valuenow={c.pct} aria-valuemin="0" aria-valuemax="100"><i style={{width:c.pct+'%'}}/></div></div>
      {c.hs.length>0&&<div className="goal-card-habits"><span>Kebiasaan terkait</span><div>{c.hs.slice(0,3).map(h=><small key={h.id}>{h.icon||'•'} {h.name}</small>)}</div></div>}
      {c.lost&&<p className="goal-lost">Kebiasaan terkait tidak aktif. Progres dapat diperbarui manual.</p>}
      <div className="goal-card-actions"><button className="btn" onClick={()=>openDetail({goal,calc:c})}>Detail</button><button className="btn" onClick={()=>setForm(goal)}>Edit</button>{c.done?<button className="btn" onClick={()=>act(()=>ok(sb.from('lh_goals').update({status:'active',completed_at:null}).eq('id',goal.id)),'Target dibuka kembali')}>Buka kembali</button>:<button className="btn p" onClick={()=>complete(goal)}>Tandai tercapai</button>}<button className="goal-delete" onClick={()=>{if(confirm('Hapus target ini? Kebiasaan dan riwayatnya tetap aman.'))act(()=>ok(sb.from('lh_goals').delete().eq('id',goal.id)),'Target dihapus')}} aria-label={'Hapus '+goal.name}><Icon n="logout" s={17}/></button></div>
     </article>;
    })}</div>:<div className="goal-no-results"><Icon n="target" s={30}/><h3>Target tidak ditemukan</h3><p className="mu">Coba kata kunci atau filter lain untuk menemukan targetmu.</p><button className="btn" onClick={reset}>Reset filter</button></div>}
   </section>}
   {goals&&goals.length===0&&!error&&<section className="goal-empty">
    <div className="goal-empty-art" aria-hidden="true"><span className="goal-empty-ring ring-one"/><span className="goal-empty-ring ring-two"/><div><Icon n="target" s={54}/><i>✦</i></div></div>
    <span className="goal-eyebrow">Mulai dengan satu tujuan</span><h2>Setiap pencapaian dimulai dari satu tujuan.</h2><p>Target membantu kamu mengubah niat menjadi langkah nyata. Tentukan tujuan, pilih kebiasaan pendukung, dan lihat progresmu tumbuh setiap hari.</p><button className="btn p" onClick={()=>setForm('new')}><Icon n="plus" s={18}/>Buat Target Pertama</button>
    <div className="goal-inspiration"><span>Butuh inspirasi?</span><div><b><i>01</i>Membaca 12 buku</b><b><i>02</i>Konsisten olahraga 30 hari</b><b><i>03</i>Menyelesaikan proyek pribadi</b></div></div>
   </section>}
  </div>
  {form&&<GoalForm key={form==='new'?'new':form.id} goal={form==='new'?null:form} habits={habits} links={form==='new'?[]:linksOf(form.id)} onClose={closeForm} onSaved={async message=>{closeForm();await load();toast(message)}}/>}
  {detailRow&&<DetailModal goal={detailRow.goal} calcData={detailRow.calc} links={linksOf(detailRow.goal.id)} onClose={closeDetail} onEdit={()=>{setDetail(null);setForm(detailRow.goal)}} onUpdate={async value=>{await act(()=>ok(sb.from('lh_goals').update({current_value:value}).eq('id',detailRow.goal.id)),'');await load()}} onComplete={()=>complete(detailRow.goal)} onReopen={()=>act(()=>ok(sb.from('lh_goals').update({status:'active',completed_at:null}).eq('id',detailRow.goal.id)),'Target dibuka kembali').finally(closeDetail)} />}
 </>;
}
