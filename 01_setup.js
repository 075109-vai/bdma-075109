// mongosh 01_setup.js   -- creates DB, collections with validation rules, indexes
const lib = db.getSiblingDB("library_a1");
["members","books","loans","loans_rejected"].forEach(c => lib[c].drop());

lib.createCollection("members", { validator: { $jsonSchema: {
  bsonType: "object", required: ["_id","name","memberType","branch","joinDate"],
  properties: {
    _id: { bsonType: "string", pattern: "^M[0-9]{4}$" },
    name: { bsonType: "string" },
    email: { bsonType: ["string","null"] },
    memberType: { enum: ["Student","Staff","Public"] },
    branch: { enum: ["Central","North","East"] },
    joinDate: { bsonType: "date" } } } } });

lib.createCollection("books", { validator: { $jsonSchema: {
  bsonType: "object", required: ["_id","isbn","title","authors","category","publishYear","copies"],
  properties: {
    _id: { bsonType: "string", pattern: "^B[0-9]{4}$" },
    isbn: { bsonType: "string" }, title: { bsonType: "string" },
    authors: { bsonType: "array", minItems: 1, items: { bsonType: "string" } },
    category: { enum: ["Science Fiction","History","Biography","Computing","Mystery","Fantasy","Science","Children"] },
    publishYear: { bsonType: "number", minimum: 1900, maximum: 2025 },
    copies: { bsonType: "array", minItems: 1, items: { bsonType: "object",
      required: ["copyId","condition"],
      properties: { copyId: { bsonType: "string" }, condition: { enum: ["New","Good","Worn"] } } } } } } } });

lib.createCollection("loans", { validator: { $jsonSchema: {
  bsonType: "object", required: ["_id","memberId","bookId","copyId","loanDate","dueDate","returnDate","status","lateFee"],
  properties: {
    memberId: { bsonType: "string" }, bookId: { bsonType: "string" }, copyId: { bsonType: "string" },
    loanDate: { bsonType: "date" }, dueDate: { bsonType: "date" },
    returnDate: { bsonType: ["date","null"] },
    status: { enum: ["Returned","On loan","Overdue"] },
    lateFee: { bsonType: "number", minimum: 0 } } } } });

lib.createCollection("loans_rejected");

lib.books.createIndex({ isbn: 1 }, { unique: true });
lib.books.createIndex({ "copies.copyId": 1 });
lib.loans.createIndex({ memberId: 1 });
lib.loans.createIndex({ bookId: 1 });
lib.loans.createIndex({ memberId: 1, copyId: 1, loanDate: 1 }, { unique: true });   // the business key used for duplicate detection
print("setup done");
