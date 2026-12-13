// mongosh 03_checks.js  -- quality checks. Run with PFX="" for clean data or PFX="raw_" for the dirty export:
//   mongosh --eval 'var PFX="raw_"' 03_checks.js        |        mongosh --eval 'var PFX=""' 03_checks.js
const lib = db.getSiblingDB("library_a1"); const p = (typeof PFX === "undefined") ? "" : PFX;
const M = lib[p+"members"], B = lib[p+"books"], L = lib[p+"loans"];
const show = (t, v) => print(t.padEnd(52) + JSON.stringify(v));

show("Counts members/books/loans", [M.countDocuments(), B.countDocuments(), L.countDocuments()]);
show("Members with email field missing", M.countDocuments({ email: { $exists: false } }));
show("Members with email null", M.countDocuments({ email: null }) - M.countDocuments({ email: { $exists: false } }));
show("Duplicate people (name+email+joinDate+type)", M.aggregate([
  { $group: { _id: { n:"$name", e:"$email", j:"$joinDate", t:"$memberType" }, c: { $sum: 1 } } }, { $match: { c: { $gt: 1 }, "_id.e": { $ne: null } } }, { $count: "groups" }]).toArray());
show("Duplicate ISBN groups", B.aggregate([{ $group: { _id: "$isbn", c: { $sum: 1 } } }, { $match: { c: { $gt: 1 } } }, { $count: "groups" }]).toArray());
show("publishYear BSON types", B.aggregate([{ $group: { _id: { $type: "$publishYear" }, c: { $sum: 1 } } }]).toArray());
show("Distinct categories", B.distinct("category").sort());
show("Distinct loan status", L.distinct("status").sort());
show("loanDate BSON types", L.aggregate([{ $group: { _id: { $type: "$loanDate" }, c: { $sum: 1 } } }]).toArray());
show("Duplicate loan keys (member+copy+loanDate)", L.aggregate([
  { $group: { _id: { m:"$memberId", c:"$copyId", d:"$loanDate" }, n: { $sum: 1 } } }, { $match: { n: { $gt: 1 } } }, { $count: "groups" }]).toArray());
show("Loans whose member does not exist", L.aggregate([
  { $lookup: { from: p+"members", localField: "memberId", foreignField: "_id", as: "m" } }, { $match: { m: { $size: 0 } } }, { $count: "n" }]).toArray());
show("Loans whose book/copy does not exist", L.aggregate([
  { $lookup: { from: p+"books", localField: "bookId", foreignField: "_id", as: "b" } },
  { $match: { $expr: { $not: [ { $in: ["$copyId", { $ifNull: [ { $reduce: { input: "$b", initialValue: [], in: { $concatArrays: ["$$value", "$$this.copies.copyId"] } } }, [] ] } ] } ] } } },
  { $count: "n" }]).toArray());
show("Negative lateFee", L.countDocuments({ lateFee: { $lt: 0 } }));
show("returnDate before loanDate (ISO values only)", L.countDocuments({
  returnDate: { $regex: /^\d{4}-/ }, loanDate: { $regex: /^\d{4}-/ }, $expr: { $lt: ["$returnDate", "$loanDate"] } })
  + L.countDocuments({ returnDate: { $type: "date" }, $expr: { $lt: ["$returnDate", "$loanDate"] } }));
show("Loans longer than 60 days (outlier check)", L.countDocuments({ returnDate: { $type: "date" },
  $expr: { $gt: [ { $dateDiff: { startDate: "$loanDate", endDate: "$returnDate", unit: "day" } }, 60 ] } }));
