// mongosh 03_checks.js -- quality checks. Set the prefix first, in a FRESH shell tab each time:
//   var PFX = "raw_"    (checks the dirty export)        or        var PFX = ""    (checks the cleaned data)
const fd = db.getSiblingDB("fooddelivery_a2"); const p = (typeof PFX === "undefined") ? "" : PFX;
const C = fd[p+"customers"], R = fd[p+"restaurants"], O = fd[p+"orders"];
const show = (t, v) => print(t.padEnd(56) + JSON.stringify(v));
const SUMITEMS = { $sum: { $map: { input: "$items", in: { $multiply: ["$$this.qty", "$$this.unitPrice"] } } } };

show("Counts customers/restaurants/orders", [C.countDocuments(), R.countDocuments(), O.countDocuments()]);
show("Customers: distinct segment values", C.distinct("segment").sort());
show("Customers: duplicate e-mail groups", C.aggregate([{ $group: { _id: "$email", n: { $sum: 1 } } }, { $match: { n: { $gt: 1 } } }, { $count: "groups" }]).toArray());
show("Restaurants: duplicate name groups", R.aggregate([{ $group: { _id: "$name", n: { $sum: 1 } } }, { $match: { n: { $gt: 1 } } }, { $count: "groups" }]).toArray());
show("Restaurants: distinct zones", R.distinct("zone").sort());
show("Orders: orderTime BSON types", O.aggregate([{ $group: { _id: { $type: "$orderTime" }, n: { $sum: 1 } } }, { $sort: { _id: 1 } }]).toArray());
show("Orders: distinct deliveryZone", O.distinct("deliveryZone").sort());
show("Orders: distinct status", O.distinct("status").sort());
show("Orders: distinct promoCode", O.distinct("promoCode").sort());
show("Orders: promoCode is empty string", O.countDocuments({ promoCode: "" }));
show("Orders: duplicate keys (customer+restaurant+time)", O.aggregate([
  { $group: { _id: { c: "$customerId", r: "$restaurantId", t: "$orderTime" }, n: { $sum: 1 } } }, { $match: { n: { $gt: 1 } } }, { $count: "groups" }]).toArray());
show("Orders: customer does not exist", O.aggregate([
  { $lookup: { from: p+"customers", localField: "customerId", foreignField: "_id", as: "x" } }, { $match: { x: { $size: 0 } } }, { $count: "n" }]).toArray());
show("Orders: restaurant does not exist", O.aggregate([
  { $lookup: { from: p+"restaurants", localField: "restaurantId", foreignField: "_id", as: "x" } }, { $match: { x: { $size: 0 } } }, { $count: "n" }]).toArray());
show("Orders: outside Jan-Jun 2025 (year not 2025 / date range)",
  O.countDocuments({ orderTime: { $regex: /^(?!2025)\d{4}-/ } }) +
  O.countDocuments({ orderTime: { $type: "date" }, $or: [ { orderTime: { $lt: ISODate("2025-01-01") } }, { orderTime: { $gte: ISODate("2025-07-01") } } ] }));
show("Orders: delivered with missing/non-positive actualMins", O.countDocuments({ status: { $regex: /^delivered\s*$/i }, $or: [ { actualMins: null }, { actualMins: { $lte: 0 } } ] }));
show("Orders: cancelled but has actualMins", O.countDocuments({ status: "Cancelled", actualMins: { $ne: null } }));
show("Orders: subtotal != sum of items", O.countDocuments({ $expr: { $ne: ["$subtotal", SUMITEMS] } }));
show("Orders: total != subtotal - discount + fee", O.countDocuments({ $expr: { $ne: ["$total", { $add: [ { $subtract: ["$subtotal", "$discount"] }, "$deliveryFee" ] }] } }));
show("Orders: discount negative or > bill", O.countDocuments({ $expr: { $or: [ { $lt: ["$discount", 0] }, { $gt: ["$discount", { $add: ["$subtotal", "$deliveryFee"] }] } ] } }));
show("Orders: outliers subtotal > 8000 (investigate)", O.countDocuments({ subtotal: { $gt: 8000 } }));
