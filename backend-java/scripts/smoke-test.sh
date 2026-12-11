#!/usr/bin/env bash
# End-to-end test of the whole donation flow. Start the API first, then run:  bash scripts/smoke-test.sh
# Needs: curl and python3 (only to read JSON).
BASE=${BASE:-http://localhost:8080/api}
PASS=0; FAIL=0

jget() { python3 -c "import sys,json; d=json.load(sys.stdin); print(eval('d'+sys.argv[1]))" "$1"; }
call() { # method path token [json-body]  -> prints body, sets CODE
  local out; out=$(curl -s -w '\n%{http_code}' -X "$1" "$BASE$2" -H 'Content-Type: application/json' \
      ${3:+-H "Authorization: Bearer $3"} ${4:+-d "$4"})
  CODE=$(echo "$out" | tail -n1); BODY=$(echo "$out" | sed '$d')
}
check() { # description expected_code
  if [ "$CODE" = "$2" ]; then echo "  PASS  $1 ($CODE)"; PASS=$((PASS+1)); else echo "  FAIL  $1 (expected $2, got $CODE) $BODY"; FAIL=$((FAIL+1)); fi
}

echo "== Auth"
call GET /health;                                                                  check "health" 200
call POST /auth/login "" '{"email":"freshmart@example.com","password":"wrong"}';    check "wrong password rejected" 401
call POST /auth/login "" '{"email":"freshmart@example.com","password":"password123"}'; check "supermarket login" 200
SM=$(echo "$BODY" | jget "['token']")
call POST /auth/login "" '{"email":"roti@example.com","password":"password123"}';   NGO=$(echo "$BODY" | jget "['token']")
call POST /auth/login "" '{"email":"admin@foodbridge.com","password":"password123"}'; ADM=$(echo "$BODY" | jget "['token']")
call GET /inventory;                                                               check "no token -> 401" 401
call GET /users "$SM";                                                             check "supermarket cannot list users" 403
call GET /users "$ADM";                                                            check "admin lists users" 200

echo "== Registration + admin verification"
call POST /auth/register "" '{"email":"new@shop.com","password":"secret1","role":"supermarket","org_name":"New Shop"}'; check "register" 201
NEWID=$(echo "$BODY" | jget "['id']")
call POST /auth/login "" '{"email":"new@shop.com","password":"secret1"}';           check "unverified cannot login" 403
call PUT /users/$NEWID/verify "$ADM" '{}';                                          check "admin verifies" 200
call POST /auth/login "" '{"email":"new@shop.com","password":"secret1"}';           check "verified can login" 200
call POST /auth/register "" '{"email":"new@shop.com","password":"secret1","role":"ngo","org_name":"x"}'; check "duplicate email" 409

echo "== Inventory"
call GET /inventory "$SM";                                                         check "list inventory" 200
echo "     items: $(echo "$BODY" | python3 -c 'import sys,json; print(len(json.load(sys.stdin)))')   first: $(echo "$BODY" | jget "[0]['item_name']") -> $(echo "$BODY" | jget "[0]['status']")"
call POST /inventory "$SM" '{"item_name":"Test Soup","category":"Canned","quantity":5,"unit":"kg","expiry_date":"2030-01-01"}'; check "create item" 201
TID=$(echo "$BODY" | jget "['id']")
call POST /inventory "$SM" '{"item_name":"Bad","category":"x","quantity":-1,"expiry_date":"2030-01-01"}'; check "negative quantity rejected" 400
call PUT /inventory/$TID "$SM" '{"item_name":"Test Soup","category":"Canned","quantity":6,"unit":"kg","expiry_date":"2030-01-01"}'; check "update item" 200
call GET "/inventory/expiring?days=5" "$SM";                                       check "expiring items" 200
call POST /inventory "$NGO" '{"item_name":"x","category":"x","quantity":1,"expiry_date":"2030-01-01"}'; check "ngo cannot add stock" 403
call DELETE /inventory/$TID "$SM";                                                 check "delete item" 200

echo "== Nearby NGOs"
call GET "/ngos/nearby?lat=21.1466&lng=79.0810" "$SM";                              check "nearby ngos" 200
echo "     nearest: $(echo "$BODY" | jget "[0]['org_name']") $(echo "$BODY" | jget "[0]['distance_km']") km"

echo "== Donation flow"
call GET /inventory "$SM"; I1=$(echo "$BODY" | jget "[0]['id']"); I2=$(echo "$BODY" | jget "[1]['id']")
call POST /donations "$SM" "{\"ngo_id\":4,\"item_ids\":[$I1,$I2]}";                  check "create donation" 201
DID=$(echo "$BODY" | jget "['id']"); echo "     donation #$DID total_kg=$(echo "$BODY" | jget "['total_kg']") details=$(echo "$BODY" | jget "['item_details']")"
call POST /donations "$SM" "{\"ngo_id\":4,\"item_ids\":[$I1]}";                      check "same item twice -> 409" 409
call PUT /inventory/$I1 "$SM" '{"item_name":"x","category":"x","quantity":1,"expiry_date":"2030-01-01"}'; check "cannot edit donated item" 409
call PUT /donations/$DID/status "$SM" '{"status":"confirmed"}';                     check "supermarket cannot confirm" 403
call PUT /donations/$DID/status "$NGO" '{"status":"delivered"}';                    check "illegal jump pending->delivered" 409
call PUT /donations/$DID/status "$NGO" '{"status":"confirmed"}';                    check "ngo confirms" 200
call GET /deliveries "$SM";                                                        check "delivery created" 200
DLID=$(echo "$BODY" | jget "[0]['id']")
call PUT /deliveries/$DLID "$SM" '{"driver_name":"Ramesh","vehicle_number":"MH31AB1234","eta_minutes":25}'; check "assign driver" 200
for s in awaiting_pickup picked_up in_transit delivered; do
  call PUT /donations/$DID/status "$SM" "{\"status\":\"$s\"}";                      check "status -> $s" 200
done
call PUT /donations/$DID/status "$SM" '{"status":"cancelled"}';                     check "cannot cancel delivered" 409
call GET /inventory "$SM"
echo "     inventory after delivery: $(echo "$BODY" | python3 -c 'import sys,json; print(len(json.load(sys.stdin)))') items (2 were donated and removed)"
call GET /notifications "$SM";                                                     check "supermarket notifications" 200
call GET /notifications "$NGO";                                                    check "ngo notifications" 200
echo "     ngo has $(echo "$BODY" | python3 -c 'import sys,json; print(len(json.load(sys.stdin)))') notifications"
call PUT /notifications/read "$NGO";                                               check "mark read" 200

echo "== Cancel flow"
call GET /inventory "$SM"; I3=$(echo "$BODY" | jget "[0]['id']")
call POST /donations "$SM" "{\"ngo_id\":5,\"items\":[{\"inventory_item_id\":$I3,\"quantity\":1}]}"; check "partial-quantity donation" 201
D2=$(echo "$BODY" | jget "['id']")
call POST /donations "$SM" "{\"ngo_id\":5,\"items\":[{\"inventory_item_id\":$I3,\"quantity\":1}]}"; check "item already in active donation -> 409" 409
I4=$(echo "$BODY" >/dev/null; curl -s "$BASE/inventory" -H "Authorization: Bearer $SM" | python3 -c 'import sys,json; print(json.load(sys.stdin)[1]["id"])')
call POST /donations "$SM" "{\"ngo_id\":5,\"items\":[{\"inventory_item_id\":$I4,\"quantity\":9999}]}"; check "over-quantity rejected" 400
call POST /donations "$SM" "{\"ngo_id\":6,\"items\":[{\"inventory_item_id\":$I4,\"quantity\":3}]}"; check "small donation to small NGO ok" 201
call POST /donations "$SM" "{\"ngo_id\":999,\"item_ids\":[$I4]}"; check "unknown NGO -> 404" 404
call PUT /donations/$D2/status "$SM" '{"status":"cancelled"}';                      check "cancel pending" 200

echo "== Admin stats"
call GET /stats "$ADM";                                                            check "dashboard" 200
echo "$BODY" | python3 -m json.tool | sed 's/^/     /'
call GET /stats "$SM";                                                             check "supermarket blocked from stats" 403

echo; echo "RESULT: $PASS passed, $FAIL failed"; [ $FAIL -eq 0 ]
