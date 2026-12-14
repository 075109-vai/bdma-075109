// mongosh 02_sample_inserts.js -- manual insertOne / insertMany into a scratch database (does not touch the real data)
const s = db.getSiblingDB("fooddelivery_demo"); s.dropDatabase();
s.customers.insertOne({ _id: "C0001", name: "Mia Khan", email: "mia.khan1@example.org", zone: "North", segment: "Regular", signupDate: new Date("2024-08-15") });
s.restaurants.insertOne({ _id: "R001", name: "Synthetic Kitchen 1", cuisine: "Pizza", zone: "North", commissionPct: 20 });
s.orders.insertMany([
  { _id: "O900001", customerId: "C0001", restaurantId: "R001", orderTime: new Date("2025-03-04T19:42:00Z"), deliveryZone: "North",
    items: [ { name: "Margherita", qty: 2, unitPrice: 240 }, { name: "Fries", qty: 1, unitPrice: 90 } ],
    subtotal: 570, discount: 100, promoCode: "FLAT100", deliveryFee: 30, total: 500, promisedMins: 35, status: "Delivered", actualMins: 41, cancelReason: null },
  { _id: "O900002", customerId: "C0001", restaurantId: "R001", orderTime: new Date("2025-03-09T13:05:00Z"), deliveryZone: "North",
    items: [ { name: "Brownie", qty: 1, unitPrice: 120 } ],
    subtotal: 120, discount: 0, promoCode: null, deliveryFee: 40, total: 160, promisedMins: 35, status: "Cancelled", actualMins: null, cancelReason: "Customer changed mind" } ]);
printjson(s.orders.find({ customerId: "C0001" }, { status: 1, promoCode: 1, total: 1 }).toArray());
