// mongosh 04_queries.js -- MongoDB basics on the CLEAN data (run 01 + load_clean.sh first)
const lib = db.getSiblingDB("library_a1");
const out = (t, v) => { print("\n== " + t); printjson(v); };

// 1 COUNT + FILTER
out("Q1 total loans", lib.loans.countDocuments());
out("Q2 overdue loans", lib.loans.countDocuments({ status: "Overdue" }));
// 2 FILTER + PROJECTION + SORT + LIMIT
out("Q3 newest 5 books published >= 2020", lib.books.find({ publishYear: { $gte: 2020 } }, { title: 1, publishYear: 1, authors: 1, _id: 0 }).sort({ publishYear: -1, title: 1 }).limit(5).toArray());
out("Q4 count books published >= 2020", lib.books.countDocuments({ publishYear: { $gte: 2020 } }));
// 3 EMBEDDED data (authors array, copies array)
out("Q5 books with 2+ authors", lib.books.countDocuments({ "authors.1": { $exists: true } }));
out("Q6 books having a Worn copy and a New copy", lib.books.countDocuments({ $and: [ { copies: { $elemMatch: { condition: "Worn" } } }, { copies: { $elemMatch: { condition: "New" } } } ] }));
// 4 GROUP
out("Q7 loans by status", lib.loans.aggregate([{ $group: { _id: "$status", n: { $sum: 1 } } }, { $sort: { n: -1 } }]).toArray());
// 5 RELATIONSHIP-AWARE (referenced data -> $lookup)
out("Q8 member M0170's loans with book title", lib.loans.aggregate([
  { $match: { memberId: "M0170" } },
  { $lookup: { from: "books", localField: "bookId", foreignField: "_id", as: "book" } }, { $unwind: "$book" },
  { $sort: { loanDate: -1 } }, { $limit: 3 },
  { $project: { _id: 1, loanDate: 1, status: 1, title: "$book.title", category: "$book.category" } }]).toArray());
out("Q9 loans per category (top 3)", lib.loans.aggregate([
  { $lookup: { from: "books", localField: "bookId", foreignField: "_id", as: "b" } }, { $unwind: "$b" },
  { $group: { _id: "$b.category", loans: { $sum: 1 } } }, { $sort: { loans: -1 } }, { $limit: 3 }]).toArray());
out("Q10 books never loaned (parent -> child, empty join)", lib.books.aggregate([
  { $lookup: { from: "loans", localField: "_id", foreignField: "bookId", as: "l" } }, { $match: { l: { $size: 0 } } }, { $count: "booksNeverLoaned" }]).toArray());
out("Q11 late fees by member type", lib.loans.aggregate([
  { $lookup: { from: "members", localField: "memberId", foreignField: "_id", as: "m" } }, { $unwind: "$m" },
  { $group: { _id: "$m.memberType", totalFees: { $sum: "$lateFee" } } }, { $sort: { totalFees: -1 } }]).toArray());
