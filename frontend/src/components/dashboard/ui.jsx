import { useState } from "react";
import { Search, ChevronLeft, ChevronRight, Inbox, RefreshCw } from "lucide-react";
import Modal from "./modal.component";

export function Title({title,hint,children}) {
  return <div className="bar"><div><h1>{title}</h1><p className="muted mt-1">{hint}</p></div><div className="tools">{children}</div></div>;
}
export function SearchBox({value,set,placeholder}) {
  return <label className="search"><Search size={16}/><input aria-label={placeholder} type="search" value={value} placeholder={placeholder} onChange={e=>set(e.target.value)}/></label>;
}
export function Select({label,value,set,options}) {
  return <select className="select" aria-label={label} value={value} onChange={e=>set(e.target.value)}>
    {options.map(o=>Array.isArray(o)?<option key={o[0]} value={o[0]}>{o[1]}</option>:<option key={o}>{o}</option>)}
  </select>;
}
export function Empty({children}) {
  return <div className="empty"><Inbox size={25}/>{children}</div>;
}
export function Pending({query}) {
  return query.isError?<div role="alert" className="panel bar">Could not load this workspace.<button className="btn" onClick={query.refetch}><RefreshCw size={15}/>Retry</button></div>:<div aria-label="Loading" role="status" className="skeleton"/>;
}
export function Badge({children,tone="good"}) {
  return <span className={"badge "+tone}>{children}</span>;
}
export function Table({head,rows,empty="No matching records",size=10}) {
  const [page,set]=useState(0);
  const last=Math.max(0,Math.ceil(rows.length/size)-1), current=Math.min(page,last);
  if(!rows.length) return <Empty>{empty}</Empty>;
  return <><div className="scroll"><table><thead><tr>{head.map(h=><th key={h}>{h}</th>)}</tr></thead>
    <tbody>{rows.slice(current*size,current*size+size).map((cells,i)=><tr key={i}>{cells.map((c,j)=><td key={j}>{c}</td>)}</tr>)}</tbody>
  </table></div>{last>0&&<div className="bar pager">Page {current+1} of {last+1}<div className="tools">
    <button className="btn" aria-label="Previous page" disabled={!current} onClick={()=>set(current-1)}><ChevronLeft size={15}/></button>
    <button className="btn" aria-label="Next page" disabled={current===last} onClick={()=>set(current+1)}><ChevronRight size={15}/></button>
  </div></div>}</>;
}
export function Confirm({title,children,close,action,busy}) {
  return <Modal title={title} close={close} busy={busy}><p className="muted">{children}</p>
    <div className="tools justify-end mt-6"><button className="btn" disabled={busy} onClick={close}>Cancel</button>
    <button className="btn danger" disabled={busy} onClick={action}>Confirm</button></div></Modal>;
}
