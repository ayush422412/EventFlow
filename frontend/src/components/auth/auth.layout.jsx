import { Layers3, Moon, Sun } from "lucide-react";
import { useState } from "react";
export default function AuthLayout({title,subtitle,children}){
  const [dark,set]=useState(document.documentElement.dataset.theme==="dark");
  return <div className="auth">
    <div className="bar"><div className="brand"><span className="logo"><Layers3 size={21}/></span>EventFlow</div>
    <button className="icon" aria-label="Switch theme" onClick={()=>{
      const mode=dark?"light":"dark";document.documentElement.dataset.theme=mode;localStorage.setItem("theme",mode);set(!dark);
    }}>{dark?<Sun size={18}/>:<Moon size={18}/>}</button></div>
    <div className="authgrid">
      <div className="intro"><div className="eyebrow">API DEVELOPMENT & DELIVERY</div>
        <h1>One workspace.<br/><em>Every request.</em></h1>
        <p>Design APIs, test endpoints and follow every webhook from event to delivery.</p>
        <svg viewBox="0 0 460 174" aria-hidden="true">
          {Array.from({length:22},(_,i)=><path key={i} d={`M0 ${40+i*5} C125 ${-100+i*14},205 ${270-i*11},320 ${68+i*2} S435 ${40+i*7},460 ${5+i*6}`} fill="none" stroke="currentColor" opacity={.28+i*.022}/>)}
        </svg>
      </div>
      <section className="panel"><h1>{title}</h1><p className="muted mt-2 mb-7">{subtitle}</p>{children}</section>
    </div>
  </div>;
}
