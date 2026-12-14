// mongosh 04_queries.js -- Assignment 2 queries on the CLEANED data (fooddelivery_a2). Run 01_setup + import first.
const fd = db.getSiblingDB("fooddelivery_a2");
const out = (t, note, v) => { print("\n== " + t); print("   " + note); printjson(v); };

out("Q0  Context counts", "[total orders, delivered, cancelled] in the cleaned collection.", [ fd.orders.countDocuments(), fd.orders.countDocuments({ status: "Delivered" }), fd.orders.countDocuments({ status: "Cancelled" }) ]);

out("Q1  PROBLEM 1: overall late-delivery rate (baseline)", "Numerator = delivered orders with actualMins > promisedMins; denominator = ALL delivered orders (cancelled orders are excluded because they have no delivery time).",
  fd.orders.aggregate([
 {
  "$match": {
   "status": "Delivered"
  }
 },
 {
  "$group": {
   "_id": null,
   "delivered": {
    "$sum": 1
   },
   "late": {
    "$sum": {
     "$cond": [
      {
       "$gt": [
        "$actualMins",
        "$promisedMins"
       ]
      },
      1,
      0
     ]
    }
   }
  }
 },
 {
  "$project": {
   "_id": 0,
   "delivered": 1,
   "late": 1,
   "lateRatePct": {
    "$round": [
     {
      "$multiply": [
       {
        "$divide": [
         "$late",
         "$delivered"
        ]
       },
       100
      ]
     },
     1
    ]
   }
  }
 }
]).toArray());

out("Q2  PROBLEM 1: late rate by delivery zone", "Same numerator/denominator, grouped by zone. Units: percent of delivered orders.",
  fd.orders.aggregate([
 {
  "$match": {
   "status": "Delivered"
  }
 },
 {
  "$group": {
   "_id": "$deliveryZone",
   "delivered": {
    "$sum": 1
   },
   "late": {
    "$sum": {
     "$cond": [
      {
       "$gt": [
        "$actualMins",
        "$promisedMins"
       ]
      },
      1,
      0
     ]
    }
   }
  }
 },
 {
  "$project": {
   "zone": "$_id",
   "_id": 0,
   "delivered": 1,
   "late": 1,
   "lateRatePct": {
    "$round": [
     {
      "$multiply": [
       {
        "$divide": [
         "$late",
         "$delivered"
        ]
       },
       100
      ]
     },
     1
    ]
   }
  }
 },
 {
  "$sort": {
   "lateRatePct": -1
  }
 }
]).toArray());

out("Q3  PROBLEM 1: late rate by time slot (hour of orderTime, UTC as stored)", "Stage order: $match -> $addFields hour -> $addFields slot -> $group -> $project -> $sort.",
  fd.orders.aggregate([
 {
  "$match": {
   "status": "Delivered"
  }
 },
 {
  "$addFields": {
   "hour": {
    "$hour": "$orderTime"
   }
  }
 },
 {
  "$addFields": {
   "slot": {
    "$switch": {
     "branches": [
      {
       "case": {
        "$and": [
         {
          "$gte": [
           "$hour",
           6
          ]
         },
         {
          "$lte": [
           "$hour",
           10
          ]
         }
        ]
       },
       "then": "1 Breakfast 06-10"
      },
      {
       "case": {
        "$and": [
         {
          "$gte": [
           "$hour",
           11
          ]
         },
         {
          "$lte": [
           "$hour",
           14
          ]
         }
        ]
       },
       "then": "2 Lunch 11-14"
      },
      {
       "case": {
        "$and": [
         {
          "$gte": [
           "$hour",
           15
          ]
         },
         {
          "$lte": [
           "$hour",
           18
          ]
         }
        ]
       },
       "then": "3 Snack 15-18"
      },
      {
       "case": {
        "$and": [
         {
          "$gte": [
           "$hour",
           19
          ]
         },
         {
          "$lte": [
           "$hour",
           22
          ]
         }
        ]
       },
       "then": "4 Dinner 19-22"
      }
     ],
     "default": "5 Late night 23-05"
    }
   }
  }
 },
 {
  "$group": {
   "_id": "$slot",
   "delivered": {
    "$sum": 1
   },
   "late": {
    "$sum": {
     "$cond": [
      {
       "$gt": [
        "$actualMins",
        "$promisedMins"
       ]
      },
      1,
      0
     ]
    }
   }
  }
 },
 {
  "$project": {
   "slot": "$_id",
   "_id": 0,
   "delivered": 1,
   "late": 1,
   "lateRatePct": {
    "$round": [
     {
      "$multiply": [
       {
        "$divide": [
         "$late",
         "$delivered"
        ]
       },
       100
      ]
     },
     1
    ]
   }
  }
 },
 {
  "$sort": {
   "slot": 1
  }
 }
]).toArray());

out("Q4  PROBLEM 1: zone x slot hot-spots, only cells with >= 40 delivered orders", "Threshold 40: below this a single order moves the rate by 2.5+ points, so small cells are not ranked. The $match on counts comes AFTER $group because the count only exists after grouping.",
  fd.orders.aggregate([
 {
  "$match": {
   "status": "Delivered"
  }
 },
 {
  "$addFields": {
   "hour": {
    "$hour": "$orderTime"
   }
  }
 },
 {
  "$addFields": {
   "slot": {
    "$switch": {
     "branches": [
      {
       "case": {
        "$and": [
         {
          "$gte": [
           "$hour",
           6
          ]
         },
         {
          "$lte": [
           "$hour",
           10
          ]
         }
        ]
       },
       "then": "1 Breakfast 06-10"
      },
      {
       "case": {
        "$and": [
         {
          "$gte": [
           "$hour",
           11
          ]
         },
         {
          "$lte": [
           "$hour",
           14
          ]
         }
        ]
       },
       "then": "2 Lunch 11-14"
      },
      {
       "case": {
        "$and": [
         {
          "$gte": [
           "$hour",
           15
          ]
         },
         {
          "$lte": [
           "$hour",
           18
          ]
         }
        ]
       },
       "then": "3 Snack 15-18"
      },
      {
       "case": {
        "$and": [
         {
          "$gte": [
           "$hour",
           19
          ]
         },
         {
          "$lte": [
           "$hour",
           22
          ]
         }
        ]
       },
       "then": "4 Dinner 19-22"
      }
     ],
     "default": "5 Late night 23-05"
    }
   }
  }
 },
 {
  "$group": {
   "_id": {
    "zone": "$deliveryZone",
    "slot": "$slot"
   },
   "delivered": {
    "$sum": 1
   },
   "late": {
    "$sum": {
     "$cond": [
      {
       "$gt": [
        "$actualMins",
        "$promisedMins"
       ]
      },
      1,
      0
     ]
    }
   },
   "overrunMins": {
    "$sum": {
     "$cond": [
      {
       "$gt": [
        "$actualMins",
        "$promisedMins"
       ]
      },
      {
       "$subtract": [
        "$actualMins",
        "$promisedMins"
       ]
      },
      0
     ]
    }
   }
  }
 },
 {
  "$match": {
   "delivered": {
    "$gte": 40
   }
  }
 },
 {
  "$project": {
   "_id": 0,
   "zone": "$_id.zone",
   "slot": "$_id.slot",
   "delivered": 1,
   "late": 1,
   "lateRatePct": {
    "$round": [
     {
      "$multiply": [
       {
        "$divide": [
         "$late",
         "$delivered"
        ]
       },
       100
      ]
     },
     1
    ]
   },
   "avgMinsOverPromise": {
    "$round": [
     {
      "$cond": [
       {
        "$gt": [
         "$late",
         0
        ]
       },
       {
        "$divide": [
         "$overrunMins",
         "$late"
        ]
       },
       0
      ]
     },
     1
    ]
   }
  }
 },
 {
  "$sort": {
   "lateRatePct": -1,
   "delivered": -1
  }
 },
 {
  "$limit": 5
 }
]).toArray());

out("Q5  RECONCILIATION: sum of zone counts must equal the delivered count", "Compare sumOfZoneCounts with the delivered figure in Q1.",
  fd.orders.aggregate([
 {
  "$match": {
   "status": "Delivered"
  }
 },
 {
  "$group": {
   "_id": "$deliveryZone",
   "n": {
    "$sum": 1
   }
  }
 },
 {
  "$group": {
   "_id": null,
   "sumOfZoneCounts": {
    "$sum": "$n"
   },
   "zones": {
    "$sum": 1
   }
  }
 },
 {
  "$project": {
   "_id": 0,
   "sumOfZoneCounts": 1,
   "zones": 1
  }
 }
]).toArray());

out("Q6  PROBLEM 2: promo scorecard (all codes + NO PROMO), only groups with >= 150 orders", "cancelRate = cancelled / all orders. avgBasket, discount% and netRevenuePerDelivered use DELIVERED orders. netRevenuePerOrderPlaced = (subtotal - discount of delivered orders) / ALL orders placed, so cancellations count against a code. Delivery fee and commission excluded.",
  fd.orders.aggregate([
 {
  "$group": {
   "_id": {
    "$ifNull": [
     "$promoCode",
     "NO PROMO"
    ]
   },
   "orders": {
    "$sum": 1
   },
   "cancelled": {
    "$sum": {
     "$cond": [
      {
       "$eq": [
        "$status",
        "Cancelled"
       ]
      },
      1,
      0
     ]
    }
   },
   "delivered": {
    "$sum": {
     "$cond": [
      {
       "$eq": [
        "$status",
        "Delivered"
       ]
      },
      1,
      0
     ]
    }
   },
   "sumSubtotal": {
    "$sum": {
     "$cond": [
      {
       "$eq": [
        "$status",
        "Delivered"
       ]
      },
      "$subtotal",
      0
     ]
    }
   },
   "sumDiscount": {
    "$sum": {
     "$cond": [
      {
       "$eq": [
        "$status",
        "Delivered"
       ]
      },
      "$discount",
      0
     ]
    }
   }
  }
 },
 {
  "$match": {
   "orders": {
    "$gte": 150
   }
  }
 },
 {
  "$project": {
   "_id": 0,
   "promo": "$_id",
   "orders": 1,
   "cancelRatePct": {
    "$round": [
     {
      "$multiply": [
       {
        "$divide": [
         "$cancelled",
         "$orders"
        ]
       },
       100
      ]
     },
     1
    ]
   },
   "avgBasket": {
    "$round": [
     {
      "$divide": [
       "$sumSubtotal",
       "$delivered"
      ]
     },
     1
    ]
   },
   "discountPctOfBasket": {
    "$round": [
     {
      "$multiply": [
       {
        "$divide": [
         "$sumDiscount",
         "$sumSubtotal"
        ]
       },
       100
      ]
     },
     1
    ]
   },
   "netRevenuePerDelivered": {
    "$round": [
     {
      "$divide": [
       {
        "$subtract": [
         "$sumSubtotal",
         "$sumDiscount"
        ]
       },
       "$delivered"
      ]
     },
     1
    ]
   },
   "netRevenuePerOrderPlaced": {
    "$round": [
     {
      "$divide": [
       {
        "$subtract": [
         "$sumSubtotal",
         "$sumDiscount"
        ]
       },
       "$orders"
      ]
     },
     1
    ]
   }
  }
 },
 {
  "$sort": {
   "netRevenuePerOrderPlaced": -1
  }
 }
]).toArray());

out("Q7  PROBLEM 2: promo usage share by customer segment ($lookup into customers)", "Share = orders with a promo / all orders of that segment.",
  fd.orders.aggregate([
 {
  "$lookup": {
   "from": "customers",
   "localField": "customerId",
   "foreignField": "_id",
   "as": "c"
  }
 },
 {
  "$unwind": "$c"
 },
 {
  "$group": {
   "_id": "$c.segment",
   "orders": {
    "$sum": 1
   },
   "withPromo": {
    "$sum": {
     "$cond": [
      {
       "$ne": [
        "$promoCode",
        null
       ]
      },
      1,
      0
     ]
    }
   }
  }
 },
 {
  "$project": {
   "_id": 0,
   "segment": "$_id",
   "orders": 1,
   "withPromo": 1,
   "promoSharePct": {
    "$round": [
     {
      "$multiply": [
       {
        "$divide": [
         "$withPromo",
         "$orders"
        ]
       },
       100
      ]
     },
     1
    ]
   }
  }
 },
 {
  "$sort": {
   "segment": 1
  }
 }
]).toArray());

out("Q8  RECONCILIATION: totals behind Q6 must match the cleaned source", "Compare with Q6: delivered orders, subtotal and discount summed over all codes.",
  fd.orders.aggregate([
 {
  "$match": {
   "status": "Delivered"
  }
 },
 {
  "$group": {
   "_id": null,
   "delivered": {
    "$sum": 1
   },
   "sumSubtotal": {
    "$sum": "$subtotal"
   },
   "sumDiscount": {
    "$sum": "$discount"
   }
  }
 },
 {
  "$project": {
   "_id": 0,
   "delivered": 1,
   "sumSubtotal": 1,
   "sumDiscount": 1
  }
 }
]).toArray());
