import express from "express";
import { z } from "zod";
import protect from "../middlewares/auth.middleware.js";
import Project from "../models/project.model.js";
import Delivery from "../models/delivery.model.js";
import ApiError from "../utils/apiError.util.js";

const router = express.Router();
router.use(protect);
const oid = z.string().regex(/^[a-f0-9]{24}$/i);
function parse(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) throw new ApiError(400, result.error.issues[0].message);
  return result.data;
}
router.use("/:project", async (req,res,next) => {
  req.workspace = await Project.findOne({_id:parse(oid,req.params.project), owner:req.user._id});
  if (!req.workspace) throw new ApiError(404,"Project not found");
  next();
});
router.get("/:project/activity", async (req,res) => {
  const from = parse(z.iso.datetime(), req.query.from);
  const to = parse(z.iso.datetime(), req.query.to);
  const range = {$gte:new Date(from), $lte:new Date(to)};
  if(range.$gte > range.$lte) throw new ApiError(400,"Invalid date range");
  const project = req.workspace._id;
  const attempts = await Delivery.aggregate([
      {$match:{project,updatedAt:{$gte:range.$gte}}},
      {$unwind:"$history"}, {$match:{"history.at":range}},
      {$sort:{"history.at":-1}}, {$limit:2001},
      {$lookup:{from:"webhookendpoints",localField:"endpoint",foreignField:"_id",as:"target"}},
      {$project:{_id:1,event:1,endpoint:1,history:1,name:{$first:"$target.name"},url:{$first:"$target.url"}}}
  ]);
  const rows = attempts.map(({history,...row})=>({...row,...history,method:"POST",source:"Webhook"}));
  res.set("Cache-Control","no-store").json({items:rows.slice(0,2000),truncated:rows.length>2000});
});
export default router;
