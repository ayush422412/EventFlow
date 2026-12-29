import { useState } from "react";
import { Link, useOutletContext, useSearchParams } from "react-router-dom";
import { Plus, Pencil, Trash2, Play, Boxes } from "lucide-react";
import { toast } from "react-hot-toast";
import { workspace } from "../services/workspace";
import { Badge, Confirm, Empty, SearchBox, Select, Table, Title } from "../components/dashboard/ui";
import Modal from "../components/dashboard/modal.component";

const methods=["GET","POST","PUT","PATCH","DELETE"];
function Editor({entry,save,close,busy}) {
  const {api,endpoint}=entry;
  const item=endpoint||api||{};
  const field=(name,label,placeholder="",value="",required=false)=><label>{label}
    <input className="field" name={name} defaultValue={item[name]??value} placeholder={placeholder} required={required}/></label>;
  const choice=(name,label,values)=><label>{label}<select name={name} className="field" defaultValue={item[name]}>
    {values.map(v=><option key={v}>{v}</option>)}</select></label>;
  function submit(e) {
    e.preventDefault();
    const data=Object.fromEntries(new FormData(e.currentTarget));
    if(endpoint){
      data.active=!!data.active;
      data.monitor=!!data.monitor;
      data.expected=Number(data.expected);
      try { new Headers(new URLSearchParams(data.headers)); } catch {return toast.error("Check your header names");}
      if([...new URLSearchParams(data.headers).keys()].some(k=>/auth|cookie|token|secret|key/i.test(k)))
        return toast.error("Enter credentials in API testing only");
    }
    save(data);
  }
  return <Modal title={(item._id?"Edit ":"New ")+(endpoint?"endpoint":"API")} busy={busy} close={close}>
    <form onSubmit={submit} className="stack">
      <div className="duo">{field("name","Name",endpoint?"List orders":"Orders","",true)}
        {endpoint?field("folder","Folder","","General",true):field("version","Version","","v1",true)}</div>
      {endpoint?<div className="duo">{choice("method","Method",methods)}{field("path","Path","/orders","",true)}</div>:
        field("baseUrl","HTTPS base URL","https://api.example.com/v1","",true)}
      {field("description","Description")}
      {endpoint&&<>
        <div className="duo">{choice("auth","Authentication",["None","Bearer","API key"])}
          {field("expected","Expected HTTP status","","200",true)}</div>
        <details open={!!item.body||!!item.query||!!item.headers}><summary>Request & response configuration</summary>
          <p className="muted">Use URL-encoded pairs. Keep secrets out of saved examples.</p>
          {field("headers","Headers","Accept=application/json&X-Version=1")}
          {field("query","Query parameters","limit=10&page=1")}
          {["body","response"].map(k=><label key={k}>{k==="body"?"Request body":"Example response"}<textarea name={k} rows={3} defaultValue={item[k]} className="field font-mono"/></label>)}
        </details>
        <label><input type="checkbox" name="active" defaultChecked={item.active??true}/> Active</label>
        <label><input type="checkbox" name="monitor" defaultChecked={item.monitor}/> Check uptime approximately every 5 minutes</label>
        <p className="muted">For public GET endpoints you control, without headers, parameters or authentication. Requires a running worker.</p>
      </>}
      <div className="tools justify-end"><button type="button" className="btn" disabled={busy} onClick={close}>Cancel</button>
        <button className="primary" disabled={busy}>Save {endpoint?"endpoint":"API"}</button></div>
    </form>
  </Modal>;
}

export default function Catalog({endpoints=false,docs=false}) {
  const {id,projectApis,base,docs:shared,project}=useOutletContext();
  const [params,setParams]=useSearchParams();
  const [search,setSearch]=useState("");
  const [folder,setFolder]=useState("");
  const [entry,open]=useState(null);
  const [send,state]=workspace.useSendMutation();
  const api=projectApis.find(a=>a._id===params.get("api"))||projectApis[0];
  const match=text=>text.toLowerCase().includes(search.toLowerCase());
  const list=[...(api?.endpoints||[])].sort((a,b)=>a.folder.localeCompare(b.folder));
  const close=()=>open(null);
  async function save(body){
    const obj=entry.endpoint||entry.api;
    const path=id+"/apis"+(entry.api?"/"+entry.api._id:"")+(entry.endpoint?"/endpoints":"")+(entry.endpoint?._id?"/"+entry.endpoint._id:"");
    const result=await send({path,method:entry.remove?"DELETE":obj?._id?"PATCH":"POST",body});
    if(result.error)return toast.error(result.error.data?.message||"Could not save changes");
    toast.success(entry.remove?"Removed":"Saved");
    close();
    setFolder("");setSearch("");
  }
  function actions(api,endpoint){
    return <div className="tools">
      {endpoint?.active&&<Link className="btn" to={base+"/testing?endpoint="+endpoint._id}><Play size={13}/>Test</Link>}
      <button className="icon" title="Edit" aria-label="Edit" onClick={()=>open({api,endpoint})}><Pencil size={15}/></button>
      <button className="icon danger" title="Delete" aria-label="Delete" onClick={()=>open({api,endpoint,remove:true})}><Trash2 size={15}/></button>
    </div>;
  }
  if(docs)return <>
    <Title title="API documentation" hint="Reference for the selected project and APIs shared with you."/>
    <section className="panel stack"><h2>EventFlow · Submit an event</h2>
      <code>POST /api/v1/events</code><p>Send JSON with an x-api-key header. A 201 response confirms ingestion. Track delivery separately in Monitoring.</p>
      <pre>{JSON.stringify({type:"order.created",payload:{orderId:"ORD101"}},null,2)}</pre>
    </section>
    {[...projectApis,...shared].map(a=><section key={a._id} className="panel stack">
      <h2>{a.name} · {a.version} {a.project!==id&&" · Shared"}</h2><code>{a.baseUrl}</code><p>{a.description}</p>
      {a.endpoints.map(e=><details key={e._id}><summary><code>{e.method} {e.path}</code> · {e.name}</summary>
        <p>{e.description}</p><p>Auth · {e.auth} / Expected status · {e.expected}</p>
        {["headers","query","body","response"].map(k=>e[k]&&<pre key={k}>{k} · {e[k]}</pre>)}</details>)}
    </section>)}
  </>;
  return <>
    <Title title={endpoints?"API endpoints":"API management"} hint={project.name+" · "+(endpoints?"Organize requests by folder.":"Manage API definitions and versions.")}>
      <button className="primary" onClick={()=>open(endpoints&&api?{api,endpoint:{}}:{})}><Plus size={16}/>{endpoints&&api?"New endpoint":"New API"}</button>
    </Title>
    <div className="tools">
      {endpoints&&api&&<>
        <Select label="API" value={api._id} set={value=>{setParams({api:value});setFolder("")}} options={projectApis.map(a=>[a._id,a.name+" · "+a.version])}/>
        <Select label="Folder" value={folder} set={setFolder} options={[["","All folders"],...new Set(list.map(e=>e.folder))]}/></>}
      <SearchBox value={search} set={setSearch} placeholder={endpoints?"Find endpoint":"Search APIs"}/>
    </div>
    {!projectApis.length?<section className="panel"><Empty>Create an API to start organizing endpoints.</Empty></section>:endpoints?
      <section className="panel"><Table head={["Method","Endpoint","Folder","Status","Actions"]} rows={list.filter(e=>(!folder||folder===e.folder)&&match([e.name,e.method,e.path,e.description].join(" "))).map(e=>[
        <code className={"verb "+e.method}>{e.method}</code>,<><b>{e.name}</b><p><code>{api.baseUrl.replace(/\/$/,"")+e.path}</code></p><small>{e.description}</small></>,e.folder,
        <Badge tone={e.active?"good":"neutral"}>{e.active?"Active":"Paused"}</Badge>,actions(api,e)
      ])}/></section>:
      <div className="cards">{projectApis.filter(a=>match(a.name+" "+a.version)).map(a=>
        <article className="panel stack" key={a._id}><div className="bar"><Boxes className="accent"/>{actions(a)}</div>
          <h2>{a.name} <Badge tone="neutral">{a.version}</Badge></h2><code>{a.baseUrl}</code><p className="muted">{a.description}</p>
          <Link className="textlink" to={base+"/endpoints?api="+a._id}>{a.endpoints.length} endpoints →</Link></article>)}
        {!projectApis.some(a=>match(a.name+" "+a.version))&&<Empty>No matching APIs</Empty>}</div>}
    {entry&&(entry.remove?<Confirm title={"Delete "+(entry.endpoint||entry.api).name+"?"} busy={state.isLoading} action={()=>save()} close={close}>
      This removes the definition{!entry.endpoint&&" and all its endpoints"} from this catalog.
    </Confirm>:<Editor entry={entry} save={save} busy={state.isLoading} close={close}/>)}
  </>;
}
