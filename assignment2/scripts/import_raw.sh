#!/bin/sh
# Imports the RAW (dirty) export into raw_* collections for the "before cleaning" checks.
: "${MONGODB_URI:?Set MONGODB_URI first (see ../../.env.example)}"
for c in customers restaurants orders; do
  mongoimport --uri "$MONGODB_URI" --db fooddelivery_a2 --collection raw_$c --drop --file ../data/raw/raw_$c.json --jsonArray
done
