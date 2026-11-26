import {BRAND} from '../lib/branding';

export default function Logo({compact=false}){
 return <span className={'brand-logo'+(compact?' brand-logo--compact':'')} role="img" aria-label={BRAND.name}>
  <img src={BRAND.mark} alt="" width="44" height="44"/>
  <span><b>Lanila</b><strong>Habits</strong></span>
 </span>;
}
