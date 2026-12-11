# FoodBridge — Complete Integrated Project

Three parts:
  1. `frontend/`     — React + TypeScript app (deploy on Vercel)
  2. `ml-api/`       — Flask ML API for expiry-risk prediction (deploy on Render)
  3. `backend-java/` — Java + JDBC + SQL REST backend (users, inventory, donations, deliveries, notifications).
                       See `backend-java/README.md`.

### Run the Java + SQL backend (Terminal 3)
```
cd backend-java
mvn package
java -jar target/foodbridge-backend.jar
```
API runs at http://localhost:8080/api/health (embedded H2 database by default, MySQL supported).
Test it with `bash scripts/smoke-test.sh`.

---

## Run locally (2 terminals)

### Terminal 1 — Flask ML API
```
cd ml-api
pip install -r requirements.txt
python app.py
```
API runs at http://localhost:5000

### Terminal 2 — React Frontend
```
cd frontend
npm install --legacy-peer-deps
npm run dev
```
App runs at http://localhost:5173

---

## Deploy

### Step 1 — Deploy ML API on Render (free)
1. Push ml-api/ folder to GitHub
2. Go to render.com → New → Web Service
3. Connect your GitHub repo
4. Set Build Command: `pip install -r requirements.txt`
5. Set Start Command:  `gunicorn app:app`
6. Click Deploy
7. Copy your Render URL (e.g. https://foodbridge-ml-api.onrender.com)

### Step 2 — Deploy Frontend on Vercel
1. Push frontend/ folder to GitHub  
2. Go to vercel.com → New Project → Import
3. Add Environment Variable:
   - Key:   VITE_ML_API_URL
   - Value: https://your-api.onrender.com
4. Click Deploy

---

## Test credentials
| Role         | Email                     | Password    |
|--------------|---------------------------|-------------|
| Supermarket  | freshmart@example.com     | password123 |
| NGO          | roti@example.com          | password123 |
| Admin        | admin@foodbridge.com      | password123 |
