import Delivery from "../models/delivery.model.js";
import Event from "../models/event.model.js";

export function summarize(rows) {
  const counts = { pending: 0, running: 0, retrying: 0, delivered: 0, dead: 0, skipped: 0 };
  for (const row of rows) counts[row._id] = row.count;
  const completed = counts.delivered + counts.dead;
  return {
    counts,
    successRate: completed ? Math.round(1000 * counts.delivered / completed) / 10 : null,
    inFlight: counts.pending + counts.running + counts.retrying,
  };
}

export async function analytics(project, days, now = new Date()) {
  const start = new Date(now);
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - days + 1);
  const match = { project, createdAt: { $gte: start, $lte: now } };
  const [rows, volume, backlog] = await Promise.all([
    Delivery.aggregate([
      { $match: match },
      { $group: { _id: "$state", count: { $sum: 1 } } },
    ]),
    Event.aggregate([
      { $match: match },
      { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, count: { $sum: 1 } } },
    ]),
    Event.countDocuments({ project, pendingDelivery: true }),
  ]);
  const series = Array.from({ length: days }, (_, i) => {
    const date = new Date(start.getTime() + i * 86400000).toISOString().slice(0, 10);
    return { date, count: volume.find(row => row._id === date)?.count ?? 0 };
  });
  return {
    ...summarize(rows), series, backlog, asOf: now,
    events: series.reduce((total, row) => total + row.count, 0),
  };
}
