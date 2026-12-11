# FoodBridge — Java + SQL Backend

REST API in **plain Java 17 + JDBC + SQL** for FoodBridge. It replaces the browser `localStorage`
in the React app with a real relational database.

| Layer | Package | What it does |
|-------|---------|--------------|
| SQL | `src/main/resources/db/schema.sql` | 6 tables, primary/foreign keys, CHECK constraints, indexes |
| SQL | `src/main/resources/db/queries.sql` | JOIN / GROUP BY / SUM / subquery reports |
| Model | `model` | `User`, `InventoryItem`, `Donation`, `DonationItem`, `Delivery`, `Notification` |
| DAO | `dao` | All JDBC + SQL (PreparedStatement, batch insert, generated keys) |
| Service | `service` | Business rules and **transactions** (commit / rollback) |
| Web | `web` | REST routing on the JDK `HttpServer`, JSON, CORS, token auth, roles |
| Util | `util` | PBKDF2 password hashing, Haversine distance, JSON helpers |

## Database tables

```
users ──< inventory_items
  │              │
  │              └──< donation_items >── donations ──── deliveries
  │                                         ▲  ▲
  └── supermarket_id / ngo_id ──────────────┘  └── 1 delivery per donation
users ──< notifications
```

## Run it

Requires **JDK 17+** and **Maven**.

```bash
cd backend-java
mvn package
java -jar target/foodbridge-backend.jar
```

API: http://localhost:8080/api/health

By default it uses an embedded **H2** database stored in `./data/` — nothing to install.
Demo data (same users as the frontend) is inserted on the first run. Every demo password is `password123`.

### Use MySQL instead

```bash
docker compose up -d                      # or use your own MySQL 8 server
export DB_URL="jdbc:mysql://localhost:3306/foodbridge?allowPublicKeyRetrieval=true&useSSL=false"
export DB_USER=root
export DB_PASSWORD=foodbridge
java -jar target/foodbridge-backend.jar
```

Tables are created automatically from `schema.sql`.

### Test everything

With the API running:

```bash
bash scripts/smoke-test.sh
```

It logs in as all three roles and walks through registration, inventory CRUD, a full donation
(pending → delivered), cancel flow, validation errors, permissions and the admin dashboard.

## Endpoints

Send `Authorization: Bearer <token>` (from `/auth/login`) on everything except the public routes.

| Method | Path | Who | Purpose |
|--------|------|-----|---------|
| GET | `/api/health` | public | Health check |
| POST | `/api/auth/register` | public | Register a supermarket/NGO (needs admin verification) |
| POST | `/api/auth/login` | public | Returns `{token, user}` |
| POST | `/api/auth/logout` · GET `/api/auth/me` | any | Session |
| GET | `/api/users` | admin | All users |
| PUT | `/api/users/{id}/verify` · `/active` | admin | Approve / deactivate (`{"verified":false}`) |
| GET | `/api/ngos/nearby?lat=&lng=` | supermarket, admin | NGOs sorted by distance (km) |
| GET | `/api/inventory[?supermarketId=]` | supermarket, admin | Stock, with `status` = critical / near_expiry / fresh |
| GET | `/api/inventory/expiring?days=5` | supermarket, admin | Items expiring soon |
| POST · PUT · DELETE | `/api/inventory[/{id}]` | supermarket | Add / edit / remove stock |
| GET | `/api/donations[/{id}]` | any | Donations of the logged-in party |
| POST | `/api/donations` | supermarket | `{ngo_id, item_ids:[..]}` or `{ngo_id, items:[{inventory_item_id, quantity}]}` |
| PUT | `/api/donations/{id}/status` | supermarket, ngo, admin | `{"status":"confirmed"}` … |
| GET | `/api/deliveries` | any | Deliveries of the logged-in party |
| PUT | `/api/deliveries/{id}` | supermarket, admin | `{driver_name, vehicle_number, eta_minutes}` |
| GET · PUT | `/api/notifications` · `/read` | any | List / mark all read |
| GET | `/api/stats` | admin | Dashboard numbers (GROUP BY / SUM queries) |

## Business rules (see `DonationService`)

- Status flow: `pending → confirmed → awaiting_pickup → picked_up → in_transit → delivered`
  (also `cancelled`, `delayed`, `partial_delivery`). Invalid jumps return **409**.
- Only the NGO can confirm. Only participants (or admin) can change a donation.
- An item cannot be donated twice, nor edited/deleted while in an active donation.
- Donation size cannot exceed the NGO's `capacity_kg`.
- Distance and ETA are calculated from GPS coordinates when not supplied.
- Creating a donation, and every status change, is **one transaction** and notifies the other party.
- On `delivered`: donated stock is removed from inventory (or reduced if only part was donated), a
  delivery record is updated, and the NGO's `meals_served` increases (1 kg ≈ 2 meals).

## Calling it from the React app

`frontend/src/services/javaApi.ts` contains a typed client for every endpoint. Set
`VITE_JAVA_API_URL` in `frontend/.env` (default `http://localhost:8080/api`).
