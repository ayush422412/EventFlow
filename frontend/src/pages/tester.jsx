import { useState } from "react";
import { Link, useOutletContext, useSearchParams } from "react-router-dom";
import { Send } from "lucide-react";
import { toast } from "react-hot-toast";
import { workspace } from "../services/workspace";
import { Title, Select, Empty } from "../components/dashboard/ui";
import { remember } from "../services/inspection";

function Request({entry,base,user}){
  const [send]=workspace.useSendMutation();
  const [result,setResult]=useState();
  const [busy,setBusy]=useState(false);
  const [tab,select]=useState("Query");
  const [auth,setAuth]=useState(entry.auth);
  const url=entry.api.baseUrl.replace(/\/$/,"")+entry.path;
  async function run(e){
    e.preventDefault();
    const fields=new FormData(e.currentTarget);
    const token=fields.get("credential");
    if(auth!=="None"&&!token){select("Auth");return toast.error("Enter a credential");}
    const start=performance.now();
    const requestBody=entry.method==="GET"?undefined:fields.get("body")||undefined;
    let status=0,response,responseHeaders={},headers;
    try{
      headers=new Headers(new URLSearchParams(fields.get("headers")));
      if(requestBody&&!headers.has("content-type"))headers.set("content-type","application/json");
      if(auth==="Bearer")headers.set("authorization","Bearer "+token);
      if(auth==="API key")headers.set("x-api-key",token);
    }catch{return toast.error("Check header values");}
    setBusy(true);
    try{
      const target=new URL(url);
      target.search=fields.get("query");
      const res=await fetch(target,{method:entry.method,headers,body:requestBody,credentials:"omit",redirect:"error",signal:AbortSignal.timeout(15000)});
      responseHeaders=Object.fromEntries(res.headers);
      response=(await res.text()).slice(0,32000);
      status=res.status;
    }catch(err){response=err.name==="TimeoutError"?"Request timed out":"Request failed. Check connectivity, redirects and the server's CORS policy.";}
    const durationMs=Math.round(performance.now()-start);
    const detail={status,durationMs,response,responseHeaders,requestBody,headers:Object.fromEntries(headers)};
    setResult(detail);
    const record=await send({path:entry.api.project+"/apis/"+entry.api._id+"/endpoints/"+entry._id+"/tests",
      method:"POST",body:{status,durationMs}});
    if(record.data) remember(user._id,record.data._id,detail,token);
    else toast.error("Result could not be added to history");
    setBusy(false);
  }
  return <div className="split">
    <form className="panel stack" onSubmit={run}>
      <div className="tools"><code className="verb">{entry.method}</code><code>{url}</code></div>
      <div className="tabs">{["Query","Headers","Auth","Body"].map(t=><button type="button" key={t} aria-pressed={tab===t} onClick={()=>select(t)}>{t}</button>)}</div>
      {["Query","Headers","Body"].map(t=><label key={t} hidden={tab!==t}>{t==="Body"?"Request body":"URL-encoded "+t.toLowerCase()+" pairs"}
        <textarea className="field font-mono" rows={6} disabled={entry.method==="GET"&&t==="Body"} name={t.toLowerCase()} defaultValue={entry[t.toLowerCase()]}/></label>)}
      <div hidden={tab!=="Auth"}><Select label="Authentication" value={auth} set={setAuth} options={["None","Bearer","API key"]}/>
        {auth!=="None"&&<input name="credential" type="password" autoComplete="off" className="field" placeholder={auth==="Bearer"?"Bearer token":"x-api-key"}/>}</div>
      <p className="muted">Sends a real browser request to the displayed URL. CORS applies. Use test data only.</p>
      <button className="primary" disabled={busy}><Send size={15}/>{busy?"Sending…":"Send request"}</button>
    </form>
    <section className="panel stack"><div className="bar"><h2>Response</h2><Link className="textlink" to={base+"/logs"}>View logs →</Link></div>
      {result?<><b>{result.status||"No response"} · {result.durationMs} ms · Expected {entry.expected}</b>
        <pre>{result.response||"Empty response"}</pre><details><summary>Response headers</summary><pre>{JSON.stringify(result.responseHeaders,null,2)}</pre></details></>:<Empty>Send a request to see its response.</Empty>}
    </section></div>;
}

export default function Tester(){
  const {projectApis,base,user}=useOutletContext();
  const [params,set]=useSearchParams();
  const entries=projectApis.flatMap(api=>api.endpoints.filter(e=>e.active).map(e=>({...e,api})));
  const entry=entries.find(e=>e._id===params.get("endpoint"))||entries[0];
  return <><Title title="API testing" hint="Test saved endpoints and inspect responses.">
    <Link to={base+"/endpoints"} className="btn">Manage endpoints</Link></Title>
    {entry?<><Select label="Request" value={entry._id} set={endpoint=>set({endpoint})} options={entries.map(e=>[e._id,[e.api.name,e.api.version,e.method,e.name].join(" · ")])}/>
    <Request key={entry._id} {...{entry,base,user}}/></>:<Empty>Create or enable an endpoint to run a test.</Empty>}</>;
}
