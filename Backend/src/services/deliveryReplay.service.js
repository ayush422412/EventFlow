import Delivery from "../models/delivery.model.js";
import ApiError from "../utils/apiError.util.js";

export async function replay(project, deliveryId) {
  const row = await Delivery.findOneAndUpdate(
    { project, _id: deliveryId, state: "dead" },
    {
      $inc: { generation: 1 },
      $set: { state: "pending", attempts: 0, due: new Date() },
      $unset: { lease: 1 },
    },
    { returnDocument: "after" }
  ).select("_id state");
  if (!row) throw new ApiError(409, "No failed delivery available for retry");
  return row;
}
