import express from "express";
import { z } from "zod";
import protect from "../middlewares/auth.middleware.js";
import Project from "../models/project.model.js";
import Delivery from "../models/delivery.model.js";
import User from "../models/user.model.js";
import { Catalog, Sample, apiInput, endpointInput } from "../models/catalog.model.js";
import ApiError from "../utils/apiError.util.js";

const router = express.Router();
router.use(protect);
const oid = z.string().regex(/^[a-f0-9]{24}$/i);
function parse(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) throw new ApiError(400, result.error.issues[0].message);
  return result.data;
}
router.get("/", async (req, res) => {
  const projects = await Project.find({owner:req.user._id}).select("_id");
  const shared = await Project.find({readers:req.user._id}).select("name");
  const apis = await Catalog.find({project:{$in:projects.map(p=>p._id)}}).lean();
  const docs = await Catalog.find({project:{$in:shared.map(p=>p._id)}})
    .select("project name version description baseUrl endpoints.name endpoints.method endpoints.path endpoints.description endpoints.expected endpoints.auth").lean();
  res.json({apis, shared, docs});
});

router.use("/:project", async (req,res,next) => {
  req.workspace = await Project.findOne({_id:parse(oid,req.params.project), owner:req.user._id});
  if (!req.workspace) throw new ApiError(404,"Project not found");
  next();
});
router.get("/:project/members", async (req,res) => {
  res.json(await User.find({_id:{$in:req.workspace.readers}}).select("email name"));
});
router.post("/:project/members", async (req,res) => {
  const email = parse(z.string().trim().toLowerCase().email(), req.body.email);
  const user = await User.findOne({email});
  if (!user || user._id.equals(req.user._id)) throw new ApiError(400,"Choose another registered EventFlow account");
  await req.workspace.updateOne({$addToSet:{readers:user._id}});
  res.sendStatus(204);
});
router.delete("/:project/members/:id", async (req,res) => {
  await req.workspace.updateOne({$pull:{readers:parse(oid,req.params.id)}});
  res.sendStatus(204);
});

router.post("/:project/apis", async (req,res) => {
  const item = await Catalog.create({...parse(apiInput,req.body),project:req.workspace._id});
  res.status(201).json(item);
});
router.use("/:project/apis/:api", async (req,res,next) => {
  req.catalog = await Catalog.findOne({project:req.workspace._id,_id:parse(oid,req.params.api)});
  if (!req.catalog) throw new ApiError(404,"API not found");
  next();
});
router.patch("/:project/apis/:api", async (req,res) => {
  req.catalog.set(parse(apiInput,req.body));
  res.json(await req.catalog.save());
});
router.delete("/:project/apis/:api", async (req,res) => {
  await req.catalog.deleteOne();
  res.sendStatus(204);
});
router.post("/:project/apis/:api/endpoints", async (req,res) => {
  req.catalog.endpoints.push(parse(endpointInput,req.body));
  res.status(201).json(await req.catalog.save());
});
router.use("/:project/apis/:api/endpoints/:id", (req,res,next) => {
  req.entry = req.catalog.endpoints.id(parse(oid,req.params.id));
  if (!req.entry) throw new ApiError(404,"Endpoint not found");
  next();
});
router.patch("/:project/apis/:api/endpoints/:id", async (req,res) => {
  req.entry.set(parse(endpointInput,req.body));
  res.json(await req.catalog.save());
});
router.delete("/:project/apis/:api/endpoints/:id", async (req,res) => {
  req.entry.deleteOne();
  await req.catalog.save();
  res.sendStatus(204);
});
router.post("/:project/apis/:api/endpoints/:id/tests", async (req,res) => {
  const {status,durationMs} = parse(z.strictObject({status:z.number().int().min(0).max(599),durationMs:z.number().min(0).max(300000)}),req.body);
  const {name,method,path,_id,expected} = req.entry;
  res.status(201).json(await Sample.create({project:req.workspace._id, endpoint:_id, name, method,
    url:req.catalog.baseUrl.replace(/\/$/,"")+path, source:"Test", status, durationMs,
    outcome:status===expected?"success":status?"unexpected_status":"network_error"}));
});

router.get("/:project/activity", async (req,res) => {
  const from = parse(z.iso.datetime(), req.query.from);
  const to = parse(z.iso.datetime(), req.query.to);
  const range = {$gte:new Date(from), $lte:new Date(to)};
  if(range.$gte > range.$lte) throw new ApiError(400,"Invalid date range");
  const project = req.workspace._id;
  const [samples, attempts] = await Promise.all([
    Sample.find({project,at:range}).sort({at:-1}).limit(2001).lean(),
    Delivery.aggregate([
      {$match:{project,updatedAt:{$gte:range.$gte}}},
      {$unwind:"$history"}, {$match:{"history.at":range}},
      {$sort:{"history.at":-1}}, {$limit:2001},
      {$lookup:{from:"webhookendpoints",localField:"endpoint",foreignField:"_id",as:"target"}},
      {$project:{_id:1,event:1,endpoint:1,history:1,name:{$first:"$target.name"},url:{$first:"$target.url"}}}
    ])
  ]);
  const rows = [...samples,...attempts.map(({history,...row})=>({...row,...history,method:"POST",source:"Webhook"}))]
    .sort((a,b)=>b.at-a.at);
  res.set("Cache-Control","no-store").json({items:rows.slice(0,2000),truncated:rows.length>2000});
});
router.use((err,req,res,next)=>next(err.code===11000 ? new ApiError(409,"That API version already exists") : err));
export default router;
