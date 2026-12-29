import { Catalog, Sample } from "../models/catalog.model.js";
import Project from "../models/project.model.js";
import { sendWebhook } from "./webhookTransport.service.js";

// Reuse the HTTPS-only, address-checked transport. Never attach credentials.
export async function checkEndpoints() {
  const due = { monitor:true, active:true, method:"GET", auth:"None",
    $or:[{nextCheck:null},{nextCheck:{$lte:new Date()}}] };
  const apis = await Catalog.find({endpoints:{$elemMatch:due}}).limit(10);
  await Promise.all(apis.map(async api => {
    if (!await Project.exists({_id:api.project})) return;
    const entry = api.endpoints.find(e=>e.active && e.monitor && (!e.nextCheck || e.nextCheck<=new Date()));
    if(!entry) return;
    const claim = await Catalog.updateOne({_id:api._id,baseUrl:api.baseUrl,
      endpoints:{$elemMatch:{...due,_id:entry._id,path:entry.path}}},
      {$set:{"endpoints.$.nextCheck":new Date(Date.now()+300000)}}, {timestamps:false});
    if(!claim.modifiedCount) return;
    const url = api.baseUrl.replace(/\/$/,"")+entry.path;
    const start = Date.now();
    let status = 0, outcome;
    try {
      status = await sendWebhook(url,{headers:{accept:"application/json"}},"GET");
      outcome = status===entry.expected ? "success" : "unexpected_status";
    } catch(error) {
      outcome = error.name || "network_error";
    }
    await Sample.create({project:api.project,endpoint:entry._id,source:"Probe",name:entry.name,
      url,method:"GET",durationMs:Date.now()-start,status,outcome});
  }));
}
