#!/bin/sh
# Imports the cleaned data. Reads the connection string from the environment (never hard-code it).
#   export MONGODB_URI="mongodb+srv://<user>:<password>@<cluster>/"    (or: set -a; . ../../.env; set +a)
# Run from the assignment1/scripts folder after 01_setup.js.
: "${MONGODB_URI:?Set MONGODB_URI first (see ../../.env.example)}"
for c in members books loans loans_rejected; do
  mongoimport --uri "$MONGODB_URI" --db library_a1 --collection $c --file ../data/clean/$c.json --jsonArray
done
