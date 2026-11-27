import Icon from './Icon';

export function LoadingState({label='Memuat data…'}){
 return <section className="state-message" aria-busy="true" aria-live="polite">
  <span className="state-icon"><Icon n="chart" s={22}/></span>
  <div className="state-copy"><b>{label}</b><span className="mu">Sebentar, kami sedang menyiapkan datamu.</span>
   <span className="state-skeleton" aria-hidden="true"><i/><i/><i/></span></div>
 </section>;
}

export function ErrorState({title='Data gagal dimuat',message,onRetry,compact=false}){
 return <section className={'state-message state-error'+(compact?' compact':'')} role="alert">
  <span className="state-icon"><Icon n="bulb" s={22}/></span>
  <div className="state-copy"><b>{title}</b><span>{message}</span>
   {onRetry&&<button className="btn" onClick={onRetry}>Coba lagi</button>}</div>
 </section>;
}
