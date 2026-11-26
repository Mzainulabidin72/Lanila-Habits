export const getTheme=()=>localStorage.getItem('th')||'system';
export function applyTheme(){const v=getTheme();document.documentElement.dataset.theme=v==='system'?(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'):v}
const colorScheme=matchMedia('(prefers-color-scheme:dark)');
const syncSystemTheme=()=>{if(getTheme()==='system'){applyTheme();window.dispatchEvent(new Event('lh-theme'))}};
if(colorScheme.addEventListener)colorScheme.addEventListener('change',syncSystemTheme);else colorScheme.addListener(syncSystemTheme);
export const setTheme=v=>{localStorage.setItem('th',v);applyTheme();window.dispatchEvent(new Event('lh-theme'))};
export const toast=m=>{const e=document.createElement('div');e.className='toast';e.textContent=m;e.setAttribute('role','status');e.setAttribute('aria-live','polite');e.setAttribute('aria-atomic','true');document.body.append(e);setTimeout(()=>e.remove(),2500)};
