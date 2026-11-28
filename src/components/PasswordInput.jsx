import {useState} from 'react';import Icon from './Icon';import {useT} from '../lib/i18n';
// Input kata sandi dengan tombol mata di dalam kolom (type=button agar tidak men-submit form).
export default function PasswordInput({id,...p}){
 const t=useT(),[show,setShow]=useState(false);
 return <div className="pw"><input id={id} type={show?'text':'password'} {...p}/>
  <button type="button" className="pw-b" aria-label={t(show?'pw.hide':'pw.show')} aria-pressed={show} onClick={()=>setShow(!show)}><Icon n={show?'eyeoff':'eye'} s={18}/></button></div>;
}
