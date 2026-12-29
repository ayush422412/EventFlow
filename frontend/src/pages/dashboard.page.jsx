import { useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { ArrowUpRight, FolderClosed, KeyRound, Plus, Webhook } from "lucide-react";
import { Badge, Empty, SearchBox, Select, Title } from "../components/dashboard/ui";
import ProjectForm from "../components/dashboard/projectForm.component";
import { Metrics } from "./operations";

export default function Dashboard({all=false}){
  const {projects,id,base}=useOutletContext();
  const [creating,create]=useState(false);
  const [search,set]=useState(""),[status,filter]=useState(""),[env,choose]=useState(""),[order,sort]=useState("Newest");
  const list=projects.filter(p=>(!status||status===p.status)&&(!env||env===p.environment)&&
    (p.name+" "+p.description).toLowerCase().includes(search.toLowerCase()));
  if(order==="Name")list.sort((a,b)=>a.name.localeCompare(b.name));
  if(order==="Oldest")list.reverse();
  return <>
    <Title title={all?"Projects":"Overview"} hint={all?"Organize your projects and environments.":"Manage your projects and track webhook deliveries."}>
      {id&&!all&&<><Link className="btn" to={base+"/api-keys"}><KeyRound size={15}/>API keys</Link>
        <Link className="btn" to={base+"/webhooks"}><Webhook size={15}/>Webhooks</Link></>}
      <button className="primary" onClick={()=>create(true)}><Plus size={16}/>New project</button>
    </Title>
    {!all&&<><div className="totals"><Link to="/dashboard/projects"><FolderClosed size={17}/>Projects <b>{projects.length}</b></Link></div>
      {!id?<section className="panel welcome"><h2>Create your first project</h2><p>Then create an API key to send events and add webhook destinations to receive them.</p>
        <button className="primary" onClick={()=>create(true)}>Create project <ArrowUpRight size={16}/></button></section>:<Metrics/>}</>}
    {all?<div className="tools">
      <SearchBox value={search} set={set} placeholder="Search projects"/>
      <Select label="Status" value={status} set={filter} options={[["","All statuses"],"Active","Draft","Archived"]}/>
      <Select label="Environment" value={env} set={choose} options={[["","All environments"],"Production","Staging","Development"]}/>
      <Select label="Sort" value={order} set={sort} options={["Newest","Oldest","Name"]}/>
    </div>:<div className="bar"><h2>Recent projects</h2><Link className="textlink" to="/dashboard/projects">View all →</Link></div>}
    <div className="cards">{list.slice(0,all?list.length:3).map(p=>
      <Link key={p._id} className="panel stack card" to={"/dashboard/projects/"+p._id}>
        <div className="bar"><span className="tile"><FolderClosed size={19}/></span><Badge tone={p.status==="Active"?"good":"neutral"}>{p.status}</Badge></div>
        <div><h2>{p.name}</h2><p className="muted line-clamp-2">{p.description||"No description"}</p></div>
        <div className="bar meta">{p.environment} <time>Created {new Date(p.createdAt).toLocaleDateString()}</time></div>
      </Link>)}</div>
    {!list.length&&all&&<Empty>{projects.length?"No matching projects":"Create your first project to get started."}</Empty>}
    {creating&&<ProjectForm close={()=>{create(false);set("");choose("");filter("")}}/>}
  </>;
}
