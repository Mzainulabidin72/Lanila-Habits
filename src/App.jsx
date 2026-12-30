import {useState,useEffect} from 'react';import useData from './hooks/useData';
import Auth from './pages/Auth';import Home from './pages/Home';import Habits from './pages/Habits';import NewHabit from './pages/NewHabit';
import Calendar from './pages/Calendar';import Stats from './pages/Stats';import Reflect from './pages/Reflect';import Settings from './pages/Settings';import HabitDetail from './pages/HabitDetail';
import Goals from './pages/Goals';import Achievements from './pages/Achievements';import useReminders from './hooks/useReminders';import History from './pages/History';import {signOut} from './lib/session';import {useT} from './lib/i18n';import Icon from './components/Icon';import Logo from './components/Logo';import PageHeader from './components/PageHeader';import {setTheme} from './lib/theme';import ResetPassword from './pages/ResetPassword';
import {ErrorState,LoadingState} from './components/StateMessage';
import MotionPage from './components/MotionPage';import useSmoothScroll from './hooks/useSmoothScroll';
// [id, ikon, label, kelas] — 'dm' disembunyikan di bottom nav HP (masuk Menu), 'mo' hanya tampil di HP
const NAV=[['home','home','Beranda'],['habits','checkc','Kebiasaan'],['calendar','calendar','Kalender'],['goals','target','Target'],['stats','chart','Statistik','dm'],['reflect','pen','Refleksi','dm'],['achievements','award','Pencapaian','dm'],['history','clock','Riwayat','dm'],['settings','settings','Pengaturan','dm'],['menu','menu','Menu','mo']];
const GR=[['nav.group.overview',['home']],['nav.group.habits',['habits','calendar','goals','stats']],['nav.group.growth',['reflect','achievements','history']],['nav.group.account',['settings']]];
export default function App(){
 const d=useData();useReminders(d.habits,d.comp);useSmoothScroll();const[,tick]=useState(0),t=useT();const [page,setPage]=useState(location.hash.slice(1)||'home'),[ob,setOb]=useState(null);
 useEffect(()=>{const f=()=>setPage(location.hash.slice(1)||'home');addEventListener('hashchange',f);return()=>removeEventListener('hashchange',f)},[]);
 useEffect(()=>{if(!d.user)return;if(d.habits.length){localStorage.setItem('ob:'+d.user.id,'1');setOb(false);return}if(ob===null)setOb(!localStorage.getItem('ob:'+d.user.id))},[d.user,d.habits,ob]);
 useEffect(()=>{const f=()=>tick(n=>n+1);addEventListener('lh-theme',f);return()=>removeEventListener('lh-theme',f)},[]);
 useEffect(()=>{if(page==='profile')location.replace('#settings')},[page]);
 if(d.loading)return <main><LoadingState label={t('loading')}/></main>;
 if(d.rec&&d.user)return <ResetPassword onDone={d.clearRec}/>;
 if(!d.user)return d.error?<main><ErrorState title="Aplikasi belum dapat dimuat" message={d.error} onRetry={d.load}/></main>:<Auth onDone={d.load}/>;
 const hid=page.startsWith('habit/')?page.slice(6):null,p=hid?'habit':[...NAV.map(n=>n[0]),'new'].includes(page)?page:'home',close=()=>{localStorage.setItem('ob:'+d.user.id,'1');setOb(false)};
 const cur=p==='habit'||p==='new'?'habits':p,sub=NAV.filter(n=>n[3]==='dm');
 let view;
 if(p==='home')view=<Home {...d} onboard={ob} onSkip={close}/>;
 else view={habits:<Habits {...d}/>,new:<NewHabit load={d.load}/>,habit:<HabitDetail id={hid} {...d}/>,calendar:<Calendar {...d}/>,goals:<Goals {...d}/>,stats:<Stats {...d}/>,reflect:<Reflect {...d}/>,achievements:<Achievements {...d}/>,history:<History {...d}/>,settings:<Settings {...d}/>,
  menu:<><PageHeader title={t('nav.menu')}/>{sub.map(n=><a key={n[0]} href={'#'+n[0]} className="card h" style={{textDecoration:'none',color:'inherit'}}><div className="ic"><Icon n={n[1]}/></div><b>{t('nav.'+n[0])}</b></a>)}</>}[p];
 const dark=document.documentElement.dataset.theme==='dark',toggleTheme=()=>{setTheme(dark?'light':'dark');tick(n=>n+1)};
 const item=n=>{const on=n[0]===cur||(n[0]==='menu'&&sub.some(s=>s[0]===cur));return <a key={n[0]} href={'#'+n[0]} className={[n[3],on?'on':''].join(' ').trim()} aria-current={on?'page':undefined}><Icon n={n[1]}/><span>{t('nav.'+n[0])}</span></a>};
 return <><nav aria-label={t('top.nav')}><div className="brand"><Logo/></div>
  <div className="sn">{GR.map(([g,ids])=><div key={g} className="sg2"><div className="gh" role="heading" aria-level="2">{t(g)}</div>{ids.map(id=>item(NAV.find(n=>n[0]===id)))}</div>)}{item(NAV.find(n=>n[0]==='menu'))}</div>
  <div className="sf"><div className="sidebar-account"><a className="sidebar-profile" href="#settings" aria-label={t('top.account')}><span className="sidebar-avatar">{d.user.avatar?<img src={d.user.avatar} alt="" width="40" height="40"/>:d.user.name[0].toUpperCase()}</span><span className="sidebar-user"><b className="ell">{d.user.name}</b><span className="mu">{d.user.verified?'Akun terverifikasi':t('user')}</span></span></a>
   <button className="ib sm" aria-label={t(dark?'top.light':'top.dark')} title={t(dark?'top.light':'top.dark')} onClick={toggleTheme}><Icon n={dark?'sun':'moon'} s={18}/></button><button className="ib sm" aria-label={t('act.logout')} title={t('act.logout')} onClick={signOut}><Icon n="logout" s={18}/></button></div>
   <div className="sidebar-powered">Lanila Habits</div>
  </div></nav><main className={['calendar','goals','stats','reflect','achievements','history','profile','settings','habits'].includes(p)?'full':p==='home'?'full home':''}><header className="topbar">
  <button className="ib theme-action" aria-label={t(dark?'top.light':'top.dark')} title={t(dark?'top.light':'top.dark')} onClick={toggleTheme}><Icon n={document.documentElement.dataset.theme==='dark'?'sun':'moon'}/></button>
  <a className="ib" href="#settings" aria-label={t('top.bell')}><Icon n="bell"/></a>
  <a className="ib av" href="#settings" aria-label={t('top.account')}>{d.user.avatar?<img src={d.user.avatar} alt="" width="44" height="44"/>:d.user.name[0].toUpperCase()}</a></header>
  <MotionPage key={p}>{d.error&&<ErrorState compact message={d.error} onRetry={d.load}/>}
  {view}</MotionPage></main></>;
}
