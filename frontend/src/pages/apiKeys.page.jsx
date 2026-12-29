import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { Plus } from "lucide-react";
import { apiKeyApi } from "../services/apiKey.api";
import { Title, Pending, Badge, Table } from "../components/dashboard/ui";
import ApiKeyDialog from "../components/dashboard/apiKeyDialog.component";

export default function ApiKeys(){
  const {project,id,projects,switchProject}=useOutletContext();
  const query=apiKeyApi.useGetApiKeysQuery(id);
  const [dialog,set]=useState(null);
  const date=value=>value?new Date(value).toLocaleString():"Never";
  return <>
    <Title title="Keys & authentication" hint="Send a key in the x-api-key header to submit events.">
      <label className="tools">Project
        <select className="select picker" value={id} onChange={e=>switchProject(e.target.value)}>
          {projects.map(p=><option key={p._id} value={p._id}>{p.name}</option>)}
        </select>
      </label>
      <button className="primary" onClick={()=>set({})}><Plus size={16}/>Create key</button>
    </Title>
    <section className="panel">
      {!query.data?<Pending query={query}/>:<Table head={["Key","Environment","Allowed events","Status","Usage","Actions"]} empty="Create a key to start submitting events." rows={query.data.map(key=>{
        const state=key.revokedAt?"Revoked":key.expiresAt&&new Date(key.expiresAt)<new Date()?"Expired":key.environment&&key.environment!==project.environment?"Out of scope":"Active";
        return [<><b>{key.name}</b><p><code>{key.prefix}&bull;&bull;&bull;&bull;</code></p></>,key.environment||"Legacy",key.eventTypes?.join(", ")||"All events",
          <Badge tone={state==="Active"?"good":"bad"}>{state}</Badge>,
          <details><summary>Details</summary>Created {date(key.createdAt)}<br/>Last used {date(key.lastUsedAt)}<br/>Expires {date(key.expiresAt)}<br/>Revoked {date(key.revokedAt)}</details>,
          !key.revokedAt&&<div className="tools"><button className="btn" onClick={()=>set({item:key,rotate:true})}>Regenerate</button><button className="danger" onClick={()=>set({item:key})}>Revoke</button></div>];
      })}/>}
    </section>
    {dialog&&<ApiKeyDialog {...dialog} project={project} projects={projects} switchProject={switchProject} close={()=>set(null)}/>}
  </>;
}
