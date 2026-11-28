import {sb} from './supabase';import {t} from './i18n';import {toast} from './theme';
// Keluar dari akun (perangkat ini saja) dengan konfirmasi.
export const signOut=async()=>{if(!confirm(t('act.confirm')))return;try{const{error}=await sb.auth.signOut({scope:'local'});if(error)throw error;location.hash=''}catch{toast(t('act.logoutFail'))}};
