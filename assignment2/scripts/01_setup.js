// mongosh 01_setup.js  -- Assignment 2 (food delivery). Creates DB, collections with validation rules, indexes.
const fd = db.getSiblingDB("fooddelivery_a2");
["customers","restaurants","orders","orders_rejected"].forEach(c => fd[c].drop());

fd.createCollection("customers", { validator: { $jsonSchema: {
  bsonType: "object", required: ["_id","name","email","zone","segment","signupDate"],
  properties: {
    _id: { bsonType: "string", pattern: "^C[0-9]{4}$" }, name: { bsonType: "string" }, email: { bsonType: "string" },
    zone: { enum: ["North","South","East","West","Central","Airport"] },
    segment: { enum: ["New","Regular","Premium"] }, signupDate: { bsonType: "date" } } } } });

fd.createCollection("restaurants", { validator: { $jsonSchema: {
  bsonType: "object", required: ["_id","name","cuisine","zone","commissionPct"],
  properties: {
    _id: { bsonType: "string", pattern: "^R[0-9]{3}$" }, name: { bsonType: "string" }, cuisine: { bsonType: "string" },
    zone: { enum: ["North","South","East","West","Central","Airport"] }, commissionPct: { bsonType: "number", minimum: 0, maximum: 40 } } } } });

fd.createCollection("orders", { validator: { $jsonSchema: {
  bsonType: "object",
  required: ["_id","customerId","restaurantId","orderTime","deliveryZone","items","subtotal","discount","promoCode","deliveryFee","total","promisedMins","status","actualMins"],
  properties: {
    customerId: { bsonType: "string" }, restaurantId: { bsonType: "string" }, orderTime: { bsonType: "date" },
    deliveryZone: { enum: ["North","South","East","West","Central","Airport"] },
    items: { bsonType: "array", minItems: 1, items: { bsonType: "object", required: ["name","qty","unitPrice"],
      properties: { name: { bsonType: "string" }, qty: { bsonType: "number", minimum: 1 }, unitPrice: { bsonType: "number", minimum: 0 } } } },
    subtotal: { bsonType: "number", minimum: 0 }, discount: { bsonType: "number", minimum: 0 },
    promoCode: { bsonType: ["string","null"] }, deliveryFee: { bsonType: "number", minimum: 0 }, total: { bsonType: "number", minimum: 0 },
    promisedMins: { bsonType: "number", minimum: 1 },
    status: { enum: ["Delivered","Cancelled"] },
    actualMins: { bsonType: ["number","null"], minimum: 1 } } } } });
fd.createCollection("orders_rejected");

fd.orders.createIndex({ customerId: 1, restaurantId: 1, orderTime: 1 }, { unique: true });   // business key used for duplicate detection
fd.orders.createIndex({ restaurantId: 1 });
fd.orders.createIndex({ deliveryZone: 1, status: 1 });
fd.orders.createIndex({ promoCode: 1 });
print("setup done");
