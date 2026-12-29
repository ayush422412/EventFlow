import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import app from "../src/app.js";
import User from "../src/models/user.model.js";
import { checkEndpoints } from "../src/services/uptime.service.js";
import { Sample } from "../src/models/catalog.model.js";

test("API lifecycle, sharing, log isolation and scoped key rotation", {
  skip: process.env.TEST_LOCAL_MONGO !== "1"
}, async t=>{
  const name="workspace_test_"+randomUUID().replaceAll("-","");
  await mongoose.connect("mongodb://127.0.0.1:27017/"+name,{serverSelectionTimeoutMS:3000});
  process.env.JWT_SECRET=randomUUID();
  const server=app.listen(0,"127.0.0.1");
  t.after(async()=>{
    server.close();
    if(mongoose.connection.name===name)await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  const [owner,reader]=await User.create(["owner","reader"].map(name=>({name,email:name+"@example.com",password:randomUUID()})));
  async function call(path,method="GET",body,status=200,user=owner,key){
    const result=await fetch("http://127.0.0.1:"+server.address().port+"/api/v1/"+path,{
      method,body:JSON.stringify(body),headers:{"content-type":"application/json",
        ...(key?{"x-api-key":key}:{authorization:"Bearer "+jwt.sign({id:user.id},process.env.JWT_SECRET)})}
    });
    const data=status===204?null:await result.json();
    assert.equal(result.status,status,path+" "+(data?.message||""));
    return data;
  }
  const p=(await call("projects","POST",{name:"Commerce",environment:"Development",status:"Draft"},201)).data;
  assert.equal(p.environment,"Development");
  const base="workspace/"+p._id;
  const api=await call(base+"/apis","POST",{name:"Store",baseUrl:"https://example.org",version:"v1",description:""},201);
  const path=base+"/apis/"+api._id+"/endpoints";
  const endpoint={name:"Health",path:"/health",method:"GET",folder:"Services",auth:"None",active:true,description:"",
    expected:200,headers:"",query:"",body:"",response:"{}"};
  const entry=(await call(path,"POST",endpoint,201)).endpoints[0];
  const target=path+"/"+entry._id;
  await call(target,"PATCH",{...endpoint,method:"DELETE",monitor:true},400);
  await call(target,"PATCH",{...endpoint,name:"Status"});
  await call(target+"/tests","POST",{status:200,durationMs:30},201);
  const activity=base+"/activity?from=2020-01-01T00:00:00Z&to=2090-01-01T00:00:00Z";
  assert.equal((await call(activity)).items[0].name,"Status");
  await checkEndpoints();
  assert.equal(await Sample.countDocuments(),1);
  await call(base+"/members","POST",{email:reader.email},204);
  const shared=await call("workspace","GET",undefined,200,reader);
  assert.equal(shared.apis.length,0);
  assert.equal(shared.docs[0].endpoints[0].response,undefined);
  await call(activity,"GET",undefined,404,reader);
  await call(target,"DELETE",undefined,404,reader);
  await call(base+"/members/"+reader.id,"DELETE",undefined,204);
  const keys="projects/"+p._id+"/api-keys";
  const options={name:"Orders",eventTypes:["order.created"]};
  const first=(await call(keys,"POST",options,201)).data;
  const second=(await call(keys,"POST",{...options,rotateId:first.apiKey.id},201)).data;
  await call("events","POST",{type:"order.created",payload:{}},401,owner,first.plainKey);
  await call("events","POST",{type:"order.deleted",payload:{}},403,owner,second.plainKey);
  await call("events","POST",{type:"order.created",payload:{}},201,owner,second.plainKey);
  await call(target,"DELETE",undefined,204);
  await call(base+"/apis/"+api._id,"DELETE",undefined,204);
});
