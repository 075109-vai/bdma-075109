// Hand-written creation/insertion example (same shapes as the full dataset). Uses a scratch DB so it does not clash with the full load.
const s = db.getSiblingDB("library_demo"); s.dropDatabase();
s.members.insertOne({ _id:"M0001", name:"Mia Khan", email:"mia.khan1@example.org", memberType:"Public", branch:"Central", joinDate:new Date("2023-04-03") });
s.books.insertOne({ _id:"B0001", isbn:"9784102872611", title:"Synthetic Title 1", authors:["Sara Berg"], category:"Biography", publishYear:1994,
  copies:[ {copyId:"B0001-1",condition:"Good"}, {copyId:"B0001-2",condition:"Good"}, {copyId:"B0001-3",condition:"Worn"} ] });
s.loans.insertMany([
  { _id:"L90001", memberId:"M0001", bookId:"B0001", copyId:"B0001-1", loanDate:new Date("2025-03-01"), dueDate:new Date("2025-03-15"), returnDate:new Date("2025-03-20"), status:"Returned", lateFee:2.5 },
  { _id:"L90002", memberId:"M0001", bookId:"B0001", copyId:"B0001-2", loanDate:new Date("2025-12-20"), dueDate:new Date("2026-01-03"), returnDate:null, status:"On loan", lateFee:0 } ]);
printjson(s.loans.find({ memberId:"M0001" }).toArray());
