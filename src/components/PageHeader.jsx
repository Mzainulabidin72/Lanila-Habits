export default function PageHeader({title,description,breadcrumb,action,actions,className=''}){
 return <header className={['page-header',className].filter(Boolean).join(' ')}>
  <div className="page-header-copy">
   {breadcrumb&&<div className="breadcrumbs" role="navigation" aria-label="Breadcrumb">{breadcrumb.map((item,i)=><span key={item.label||item} aria-current={i===breadcrumb.length-1?'page':undefined}>{item.href&&i!==breadcrumb.length-1?<a href={item.href}>{item.label}</a>:item.label||item}{i<breadcrumb.length-1&&<span aria-hidden="true">/</span>}</span>)}</div>}
   <h1>{title}</h1>{description&&<p className="mu">{description}</p>}
  </div>
  {(action||actions)&&<div className="page-header-actions">{action}{actions}</div>}
 </header>;
}
