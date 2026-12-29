import { useState } from "react";
import { Empty } from "./ui";

export default function Traffic({rows,from,to}){
  const [mode,set]=useState("Requests");
  const bins=Array.from({length:24},()=>[]);
  const span=Math.max(to-from,1);
  for(const r of rows){
    const index=Math.min(23,Math.max(0,Math.floor((Date.parse(r.at)-from)/span*24)));
    bins[index].push(r);
  }
  const latency=mode==="Latency";
  const value=items=>latency?Math.round(items.reduce((sum,r)=>sum+r.durationMs,0)/(items.length||1)):items.length;
  const peak=Math.max(4,Math.ceil(Math.max(...bins.map(value))/4)*4);
  const label=i=>new Date(from+span*i/24).toLocaleString(undefined,span>86400000?{month:"short",day:"numeric"}:{hour:"2-digit",minute:"2-digit"});
  const [point,hover]=useState(null);
  return <section className="panel traffic">
    <div className="bar"><h2>API performance</h2><div className="tabs">
      {["Requests","Latency"].map(m=><button key={m} onClick={()=>set(m)} aria-pressed={m===mode}>{m}</button>)}
    </div></div>
    <div className="legend"><span className="dot"/>{latency?"Average response (ms)":"Successful"}
      {!latency&&<><span className="dot coral"/>Errors</>}</div>
    {!rows.length?<Empty>Traffic will appear after your first test, probe or webhook attempt.</Empty>:
    <div className="plot" onMouseLeave={()=>hover(null)}>
      {[0,1,2,3,4].map(i=><div className="gridline" style={{bottom:i*25+"%"}} key={i}><span>{peak*i/4}</span></div>)}
      {bins.map((items,i)=>{
        const good=items.filter(r=>r.outcome==="success").length;
        const total=value(items);
        const description=label(i)+" · "+(latency?(items.length?total+" ms":"No data"):good+" OK / "+(total-good)+" errors");
        return <div className="bucket" key={i} onMouseEnter={()=>hover(i)} tabIndex={0} onFocus={()=>hover(i)} onBlur={()=>hover(null)} aria-label={description}>
          <div className="column" style={{height:100*total/peak+"%"}}>
            {!latency&&<div className="coral" style={{height:100*(total-good)/(total||1)+"%"}}/>}
          </div>
          {point===i&&<span className="tip" style={i>11?{right:0}:{left:0}}>{description}</span>}
        </div>;
      })}
      <div className="axis">{[0,6,12,18,24].map(i=><span key={i}>{label(i)}</span>)}</div>
    </div>}
  </section>;
}
