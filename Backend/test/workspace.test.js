import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import app from "../src/app.js";
import User from "../src/models/user.model.js";
test("Project isolation and scoped key rotation", {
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
        authorization:"Bearer "+jwt.sign({id:user.id},process.env.JWT_SECRET),...(key?{"x-api-key":key}:{})}
    });
    const data=status===204?null:await result.json();
    assert.equal(result.status,status,path+" "+(data?.message||""));
    return data;
  }
  const p=(await call("projects","POST",{name:"Commerce",environment:"Development",status:"Draft"},201)).data;
  assert.equal(p.environment,"Development");
  const base="workspace/"+p._id;
  const activity=base+"/activity?from=2020-01-01T00:00:00Z&to=2090-01-01T00:00:00Z";
  assert.deepEqual((await call(activity)).items,[]);
  await call(activity,"GET",undefined,404,reader);
  const keys="projects/"+p._id+"/api-keys";
  const options={name:"Orders",eventTypes:["order.created"]};
  const first=(await call(keys,"POST",options,201)).data;
  const second=(await call(keys,"POST",{...options,rotateId:first.apiKey.id},201)).data;
  await call("events","POST",{type:"order.created",payload:{}},401,owner,first.plainKey);
  await call("events","POST",{type:"order.deleted",payload:{}},403,owner,second.plainKey);
  await call("events","POST",{type:"order.created",payload:{}},201,owner,second.plainKey);
});
