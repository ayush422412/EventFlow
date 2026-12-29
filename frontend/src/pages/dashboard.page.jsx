import { useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { ArrowUpRight, FolderClosed, Plus, Boxes } from "lucide-react";
import { Badge, Empty, SearchBox, Select, Title } from "../components/dashboard/ui";
import ProjectForm from "../components/dashboard/projectForm.component";
import { Metrics } from "./operations";

export default function Dashboard({all=false}){
  const {projects,apis,base,id}=useOutletContext();
  const [creating,create]=useState(false);
  const [search,set]=useState(""),[status,filter]=useState(""),[env,choose]=useState(""),[order,sort]=useState("Newest");
  const list=projects.filter(p=>(!status||status===p.status)&&(!env||env===p.environment)&&
    (p.name+" "+p.description).toLowerCase().includes(search.toLowerCase()));
  if(order==="Name")list.sort((a,b)=>a.name.localeCompare(b.name));
  if(order==="Oldest")list.reverse();
  return <>
    <Title title={all?"Projects":"Overview"} hint={all?"Organize your services and environments.":"Workspace totals and performance for the selected project."}>
      {id&&!all&&<Link className="btn" to={base+"/testing"}>Test API <ArrowUpRight size={15}/></Link>}
      <button className="primary" onClick={()=>create(true)}><Plus size={16}/>New project</button>
    </Title>
    {!all&&<><div className="totals"><Link to="/dashboard/projects"><FolderClosed size={17}/>Projects <b>{projects.length}</b></Link>
      <Link to={id?base+"/apis":"/dashboard/projects"}><Boxes size={17}/>Total APIs <b>{apis.length}</b></Link>
      <Link to={id?base+"/endpoints":"/dashboard/projects"}>Endpoints <b>{apis.reduce((n,a)=>n+a.endpoints.length,0)}</b></Link></div>
      {!id?<section className="panel welcome"><h2>Set up your first API project</h2><p>Start with a project, add an API definition, then send a request or subscribe to an event.</p>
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
        <div className="bar meta">{p.environment} · {apis.filter(a=>a.project===p._id).length} APIs <time>{new Date(p.createdAt).toLocaleDateString()}</time></div>
      </Link>)}</div>
    {!list.length&&all&&<Empty>{projects.length?"No matching projects":"Create your first project to get started."}</Empty>}
    {creating&&<ProjectForm close={()=>{create(false);set("");choose("");filter("")}}/>}
  </>;
}
