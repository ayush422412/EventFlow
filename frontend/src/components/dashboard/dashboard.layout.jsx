import { useState } from "react";
import { Link, Outlet, useLocation, useNavigate, useMatch } from "react-router-dom";
import { LayoutGrid, FolderClosed, Boxes, Waypoints, KeyRound, BookOpen, FlaskConical, ChartNoAxesCombined, ScrollText, Webhook, Users, Settings2, PanelLeft, Sun, Moon, Menu, X, ChevronRight, CircleHelp, Layers3 } from "lucide-react";
import LogoutButton from "../auth/logoutButton.component";
import { projectApi } from "../../services/project.api";
import { workspace } from "../../services/workspace";
import { Pending } from "./ui";

const groups = [
  ["Workspace",["","Overview",LayoutGrid],["projects","Projects",FolderClosed]],
  ["Develop",["apis","API management",Boxes],["endpoints","API endpoints",Waypoints],["api-keys","Keys & authentication",KeyRound],["docs","API documentation",BookOpen],["testing","API testing",FlaskConical]],
  ["Observe",["monitoring","Monitoring & analytics",ChartNoAxesCombined],["logs","Logs & activity",ScrollText],["webhooks","Webhooks",Webhook]],
  ["Organization",["team","Team & members",Users],["profile","Settings",Settings2]]
];
const links = groups.flatMap(g=>g.slice(1));
export default function DashboardLayout({user}) {
  const [open,setOpen]=useState(false);
  const [compact,collapse]=useState(localStorage.getItem("compact")==="true");
  const [dark,theme]=useState(document.documentElement.dataset.theme==="dark");
  const {pathname}=useLocation();
  const match=useMatch("/dashboard/projects/:id/*");
  const route=match?.params["*"] || pathname.split("/")[2] || "";
  const title=links.find(([key])=>key===route)?.[1];
  const go=useNavigate();
  const projectsQuery=projectApi.useGetProjectsQuery();
  const catalog=workspace.useCatalogQuery();
  const projects=projectsQuery.data || [];
  const storage="project:"+user._id;
  const [chosen,choose]=useState(localStorage.getItem(storage));
  const selected=match?.params.id || chosen;
  const project=projects.find(p=>p._id===selected) || (!match && projects[0]);
  const id=project?._id;
  const base="/dashboard/projects/"+id;
  const url=key=>["","projects","profile","docs"].includes(key)?"/dashboard"+(key?"/"+key:""):id?base+"/"+key:"/dashboard/"+key;
  function switchProject(value){
    choose(value);
    localStorage.setItem(storage,value);
    if(match || needsProject) go("/dashboard/projects/"+value+(route==="projects"?"":"/"+route));
  }
  const data=catalog.data || {apis:[],docs:[],shared:[]};
  const context={...data, project, projects, user, id, base, catalog, projectApis:data.apis.filter(a=>a.project===id)};
  const needsProject=!["","projects","profile","docs"].includes(route);
  return <div className={"shell"+(compact?" compact":"")+(open?" opened":"")}>
    {open&&<button aria-label="Dismiss menu" className="shade" onClick={()=>setOpen(false)}/>}
    <aside>
      <div className="brand"><span className="logo"><Layers3 size={21}/></span><b>EventFlow</b><button className="mobile" aria-label="Close navigation" onClick={()=>setOpen(false)}><X/></button></div>
      <nav>{groups.map(([group,...items])=><section key={group}><small>{group}</small>
        {items.map(([key,label,Icon])=><Link key={key} title={label} aria-label={label} aria-current={route===key?"page":undefined}
          to={url(key)} onClick={()=>setOpen(false)}><Icon size={17}/><span>{label}</span></Link>)}
      </section>)}</nav>
      <Link to="/dashboard/profile" className="account" onClick={()=>setOpen(false)}><span className="avatar">{user.name.slice(0,2).toUpperCase()}</span><div><b>{user.name}</b><p>{user.email}</p></div></Link>
    </aside>
    <div className="stage">
      <header>
        <button className="mobile icon" aria-label="Open navigation" onClick={()=>setOpen(true)}><Menu size={19}/></button>
        <button className="desktop icon" title="Collapse sidebar" aria-label="Toggle sidebar" onClick={()=>{collapse(!compact);localStorage.setItem("compact",String(!compact))}}><PanelLeft size={18}/></button>
        <div className="crumb">Workspace <ChevronRight size={14}/><strong>{title}</strong></div>
        <div className="tools ml-auto">
          {projects.length>0&&<select className="select picker" aria-label="Selected project" value={id||""} onChange={e=>switchProject(e.target.value)}>
            {!id&&<option disabled value="">Select project</option>}{projects.map(p=><option value={p._id} key={p._id}>{p.name}</option>)}
          </select>}
          <Link className="icon desktop" aria-label="Documentation" title="Documentation" to="/dashboard/docs"><CircleHelp size={18}/></Link>
          <button className="icon" title="Switch theme" aria-label="Switch theme" onClick={()=>{
            const mode=dark?"light":"dark"; document.documentElement.dataset.theme=mode; localStorage.setItem("theme",mode);theme(!dark);
          }}>{dark?<Sun size={18}/>:<Moon size={18}/>}</button>
          <LogoutButton/>
        </div>
      </header>
      <main key={pathname+id}>
        {!projectsQuery.data?<Pending query={projectsQuery}/>:!catalog.data && ["","projects","apis","endpoints","testing","docs","team"].includes(route)?<Pending query={catalog}/>:
        !id&&needsProject?<div className="panel stack"><h1>{title}</h1><p>Select or create a project to use this workspace.</p><Link className="primary" to="/dashboard/projects">Open projects</Link></div>:
        <Outlet context={context}/>}
      </main>
    </div>
  </div>;
}
