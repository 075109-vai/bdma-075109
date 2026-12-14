#!/bin/sh
# Imports the cleaned data. Reads the connection string from the environment (never hard-code it).
#   export MONGODB_URI="mongodb+srv://<user>:<password>@<cluster>/"    (or: set -a; . ../../.env; set +a)
# Run from assignment2/scripts after 01_setup.js.
: "${MONGODB_URI:?Set MONGODB_URI first (see ../../.env.example)}"
for c in customers restaurants orders orders_rejected; do
  mongoimport --uri "$MONGODB_URI" --db fooddelivery_a2 --collection $c --file ../data/clean/$c.json --jsonArray
done
