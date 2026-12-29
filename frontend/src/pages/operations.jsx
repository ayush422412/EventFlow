import { useEffect, useRef, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { Activity, Clock3, Radio, TriangleAlert, RefreshCw, ArrowUpRight, ShieldCheck } from "lucide-react";
import { toast } from "react-hot-toast";
import { workspace } from "../services/workspace";
import { inspect } from "../services/inspection";
import { Badge, Empty, Pending, SearchBox, Select, Table, Title, Confirm } from "../components/dashboard/ui";
import Modal from "../components/dashboard/modal.component";
import Traffic from "../components/dashboard/Traffic";
import Webhooks from "../components/dashboard/Webhooks";
import DeliveryLog from "../components/dashboard/deliveryLog";
import DeliveryStats from "../components/dashboard/deliveryStats";

const periods=[["15","Last 15 minutes"],["60","Last 1 hour"],["1440","Last 24 hours"],["10080","Last 7 days"],["43200","Last 30 days"],["custom","Custom dates"]];
const pct=(n,total)=>total?(100*n/total).toFixed(1)+"%":"—";
const ok=r=>r.outcome==="success";
const avg=rows=>rows.length?Math.round(rows.reduce((n,r)=>n+r.durationMs,0)/rows.length)+" ms":"—";
const time=at=>new Date(at).toLocaleString();
function useActivity(){
  const {id}=useOutletContext();
  const [range,set]=useState("10080");
  const [start,a]=useState(()=>new Date(Date.now()-604800000).toISOString().slice(0,10));
  const [end,b]=useState(()=>new Date().toISOString().slice(0,10));
  const [endpoint,pick]=useState("");
  const [source,select]=useState("");
  const invalid=range==="custom"&&(!start||!end||end<start);
  const query=workspace.useActivityQuery({id,range,start,end},{skip:!id||invalid,pollingInterval:15000});
  const all=query.currentData?.items||[];
  const rows=all.filter(r=>(!endpoint||r.endpoint===endpoint)&&(!source||r.source===source));
  const endpoints=[...new Map(all.map(r=>[r.endpoint,r.name||r.endpoint]))];
  const to=range==="custom"?Date.parse(end+"T23:59:59.999"):query.fulfilledTimeStamp || 0;
  const from=range==="custom"?Date.parse(start+"T00:00"):to-range*60000;
  const filters=<div className="tools">
    <Select label="Time range" value={range} set={set} options={periods}/>
    {range==="custom"&&<><input className="select" aria-label="Start" type="date" value={start} onChange={e=>a(e.target.value)}/>
      <input className="select" aria-label="End" type="date" value={end} onChange={e=>b(e.target.value)}/></>}
    <Select label="Traffic source" value={source} set={select} options={[["","All sources"],"Test","Probe","Webhook"]}/>
    <Select label="Endpoint" value={endpoint} set={pick} options={[["","All endpoints"],...endpoints]}/>
    <button className="btn" title="Refresh" aria-label="Refresh activity" disabled={!id||invalid||query.isFetching} onClick={()=>query.refetch()}><RefreshCw size={15}/></button>
  </div>;
  const pending=invalid?<p role="alert">Choose a valid start and end date.</p>:id&&!query.currentData?<Pending query={query}/>:null;
  const notice=query.currentData?.truncated?"Showing the latest 2,000 attempts. Narrow the range for more detail.":query.isError?"Refresh failed. Showing the last available results.":"";
  return {filters,rows,pending,from,to,notice,range};
}

function RequestDetail({row,close}){
  const {user,id}=useOutletContext();
  const q=workspace.useEventDetailQuery({id,event:row.event},{skip:!row.event});
  const detail=inspect(user._id,row._id);
  return <Modal title={row.name||"Request details"} close={close}>
    <div className="stack"><code>{row.method} {row.url||row.endpoint}</code>
    <p>{time(row.at)} · {row.durationMs} ms</p>
    <Badge tone={ok(row)?"good":"bad"}>{row.status||"No HTTP status"} · {row.outcome}</Badge>
    {row.event&&<><p>Delivery · {row._id}</p><p>Event · {row.event}</p>
      {q.data?<pre>{JSON.stringify(q.data.data,null,2)}</pre>:<Pending query={q}/>}</>}
    {detail?Object.entries(detail).map(([k,v])=><div key={k}><h3>{k}</h3><pre>{v||"Empty"}</pre></div>):
      <p className="muted">Full headers and bodies are available only for recent tests in the current browser session. Webhook receivers report HTTP status only.</p>}
    <button className="btn" onClick={close}>Close</button></div>
  </Modal>;
}

function History({rows,short=false}){
  const [row,set]=useState(null);
  return <><Table head={["Request","Source","Status","Time","Timestamp",""]} rows={(short?rows.slice(0,5):rows).map(r=>[
    <div className="tools"><code className={"verb "+r.method}>{r.method}</code><div><b>{r.name||"Removed endpoint"}</b>{!short&&<p className="muted">{r.url||r.endpoint}</p>}</div></div>,
    r.source,<Badge tone={ok(r)?"good":"bad"}>{r.status||r.outcome}</Badge>,r.durationMs+" ms",time(r.at),
    <button className="icon" title="Inspect request" aria-label="Inspect request" onClick={()=>set(r)}><ArrowUpRight size={16}/></button>
  ])} empty="No recorded requests for these filters."/>
    {row&&<RequestDetail row={row} close={()=>set(null)}/>}</>;
}

export function Metrics({full=false}){
  const {id,project,base}=useOutletContext();
  const {filters,rows,pending,from,to,notice,range}=useActivity();
  const lastPoll=useRef(null);
  useEffect(()=>{
    if (!full || pending) return;
    const previous=lastPoll.current;
    lastPoll.current={id,to,range};
    if (range==='custom' || previous?.range!==range || previous.id!==id || !previous.to || to<=previous.to) return;
    const recent=rows.filter(row=>!ok(row) && Date.parse(row.at)>previous.to);
    if (recent.length) toast.error(recent.length===1
      ? "Request failed on "+recent[0].name
      : recent.length+" new failed requests");
  },[full,id,pending,rows,to,range]);
  const health=workspace.useHealthQuery(undefined,{pollingInterval:30000});
  const count=rows.length,success=rows.filter(ok).length, probes=rows.filter(r=>r.source==="Probe");
  const groups=Object.groupBy(rows,r=>r.endpoint);
  const failures=Object.values(groups).filter(g=>!ok(g[0]));
  const kpis=[["Requests",count.toLocaleString(),Activity],["Probe uptime",pct(probes.filter(ok).length,probes.length),Radio],
    ["Avg. response",avg(rows),Clock3],["Error rate",pct(count-success,count),TriangleAlert]];
  return <div className="stack">
    <div className="bar"><h2>{project?.name||"Workspace"} · Traffic</h2>{id&&filters}</div>
    {notice&&<p role="status">{notice}</p>}
    {pending||<>
      <div className="metrics">{kpis.map(([label,value,Icon])=><div className="panel metric" key={label}>
        <div className="bar"><span>{label}</span><Icon size={17}/></div><strong>{value}</strong>
      </div>)}</div>
      <div className="split wide"><Traffic {...{rows,from,to}}/>
        <section className="panel stack"><div className="bar"><h2>System health</h2><ShieldCheck size={18} className="accent"/></div>
          <div className="bar">API & database <Badge tone={health.isError?"bad":"good"}>{health.isError?"Unavailable":health.data?.success?"Healthy":"Checking"}</Badge></div>
          <div className={count?"ring":"ring blank"} style={{"--angle":(success/(count||1)*360)+"deg"}}><div><strong>{pct(success,count)}</strong><small>Success rate</small></div></div>
          <div className="bar"><span><i className="dot"/> Successful</span><b>{success}</b></div>
          <div className="bar"><span><i className="dot coral"/> Failed</span><b>{count-success}</b></div>
        </section>
      </div>
      {full&&<>
        <div className="split">
          <section className="panel stack"><h2>HTTP status codes</h2>
            {!count&&<Empty>No HTTP results yet</Empty>}
            {Object.entries(Object.groupBy(rows,r=>r.status||"No response")).map(([code,items])=><div key={code}>
              <div className="bar"><code>{code}</code><b>{items.length}</b></div><progress value={items.length} max={count}/></div>)}
          </section>
          <section className="panel stack"><h2>Alerts · Latest endpoint results</h2>
            {!failures.length?<p className="muted">No failing endpoints in this view.</p>:failures.map(([r])=>
              <Link key={r.endpoint} className="bar" to={base+"/logs"}>{r.name||r.endpoint}<Badge tone="bad">{r.status||r.outcome}</Badge></Link>)}
          </section>
        </div>
        <section className="panel"><h2>Endpoint health</h2><Table head={["Endpoint","Latest result","Requests","Avg. latency","Success"]} rows={Object.values(groups).map(g=>[
          g[0].name||g[0].endpoint,<Badge tone={ok(g[0])?"good":"bad"}>{g[0].outcome}</Badge>,g.length,avg(g),pct(g.filter(ok).length,g.length)
        ])}/></section>
      </>}
      <section className="panel"><div className="bar"><h2>Recent API activity</h2>{id&&<Link className="textlink" to={base+"/logs"}>View logs →</Link>}</div>
        <History short rows={rows}/></section>
      <p className="muted">Recorded tests, uptime checks and webhook attempts · Refreshes every 15 seconds. Uptime uses scheduled checks only.</p>
    </>}
  </div>;
}
export function Observe(){
  const {id}=useOutletContext();
  return <><Title title="Monitoring & analytics" hint="Track API performance and inspect endpoint health."/><Metrics full/>
    <DeliveryStats id={id}/></>;
}
export function Logs(){
  const {id}=useOutletContext();
  const {filters,rows,pending,notice}=useActivity();
  const [q,set]=useState(""), [method,pick]=useState(""), [status,choose]=useState("");
  const filtered=rows.filter(r=>(!method||method===r.method)&&(!status||ok(r)===(status==="Success"))&&
    [r.method,r.name,r.url,r.event,r._id,r.outcome,r.status].join(" ").toLowerCase().includes(q.toLowerCase()));
  return <><Title title="Logs & activity" hint="Inspect requests and replay failed webhook deliveries."/>
    {filters}<div className="tools"><SearchBox value={q} set={set} placeholder="Search URLs, IDs, status…"/>
      <Select label="HTTP method" value={method} set={pick} options={[["","All methods"],"GET","POST","PUT","PATCH","DELETE"]}/>
      <Select label="Result" value={status} set={choose} options={[["","All results"],"Success","Error"]}/></div>
    {notice&&<p>{notice}</p>}{pending||<section className="panel"><History key={q+method+status} rows={filtered}/></section>}
    <DeliveryLog id={id}/></>;
}
export function WebhookPage(){
  const {id,project}=useOutletContext();
  return <><Title title="Webhooks" hint={project.name+" · Configure outbound event subscriptions."}/><div className="panel"><Webhooks id={id}/></div></>;
}
export function Team(){
  const {id,user,project}=useOutletContext();
  const query=workspace.useMembersQuery(id);
  const [send,state]=workspace.useSendMutation();
  const [remove,set]=useState(null);
  async function change(e){
    e?.preventDefault();
    const form=e?.currentTarget;
    const result=await send({method:remove?"DELETE":"POST",path:id+"/members"+(remove?"/"+remove._id:""),body:remove?undefined:{email:form.email.value}});
    if(result.error)return toast.error(result.error.data?.message||"Could not change access");
    form?.reset();set(null);toast.success("Access updated");
  }
  return <><Title title="Team & members" hint={project.name+" · Share read-only API documentation with existing EventFlow accounts."}/>
    <form className="panel stack" onSubmit={change}><label>Member email<input name="email" required type="email" className="field" placeholder="teammate@example.com"/></label>
      <p className="muted">Readers can see API names, versions, URLs and endpoint descriptions. They cannot access logs, keys or request examples.</p>
      <button className="primary" disabled={state.isLoading}>Grant documentation access</button></form>
    <section className="panel">{!query.data?<Pending query={query}/>:<Table head={["Member","Email","Role",""]} rows={[[user.name,user.email,"Owner",""],...query.data.map(m=>[m.name,m.email,"Reader",<button className="danger" onClick={()=>set(m)}>Remove</button>])]}/>}</section>
    {remove&&<Confirm title="Remove access?" action={()=>change()} close={()=>set(null)} busy={state.isLoading}>{remove.email} will lose access to this project's documentation.</Confirm>}</>;
}
