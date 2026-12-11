"""
FoodBridge — Expiry Risk Prediction API
Deploy on Render: gunicorn app:app
Local:           python app.py
"""

import os
from flask import Flask, request, jsonify
from flask_cors import CORS
import pickle
import numpy as np

app = Flask(__name__)

# Allow all origins (React app on Vercel can call this)
CORS(app, origins="*")

# ── Load model ───────────────────────────────────────────────────────────────
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

with open(os.path.join(BASE_DIR, "expiry_model.pkl"), "rb") as f:
    bundle  = pickle.load(f)
    model   = bundle["model"]
    encoder = bundle["encoder"]
    FEATURES= bundle["features"]

LABELS = {0: "Low", 1: "Medium", 2: "High"}
COLORS = {0: "#10B981", 1: "#F59E0B", 2: "#EF4444"}

# ── Health check ─────────────────────────────────────────────────────────────
@app.route("/", methods=["GET"])
def health():
    return jsonify({
        "status": "FoodBridge ML API is running",
        "model":  "XGBoost Expiry Risk Classifier",
        "accuracy": "94.50%"
    })

# ── Single prediction ─────────────────────────────────────────────────────────
@app.route("/predict", methods=["POST"])
def predict():
    try:
        data = request.get_json(force=True)

        days_until_expiry      = max(0, int(data["shelf_life_days"]) - int(data["days_since_received"]))
        sale_rate              = float(data["daily_sale_rate"])
        projected_days_to_sell = round(float(data["quantity"]) / sale_rate, 2) if sale_rate > 0 else 9999

        cat = data.get("category", "Other")
        try:
            cat_enc = int(encoder.transform([cat])[0])
        except ValueError:
            cat_enc = 0

        row = [[
            cat_enc,
            int(data["quantity"]),
            int(data["shelf_life_days"]),
            int(data["days_since_received"]),
            days_until_expiry,
            sale_rate,
            int(data.get("day_of_week", 0)),
            int(data.get("month", 1)),
            projected_days_to_sell,
        ]]

        pred  = int(model.predict(row)[0])
        probs = model.predict_proba(row)[0]

        rec_map = {
            2: "Donate immediately — high risk of expiry before sale",
            1: "Schedule donation soon — moderate risk",
            0: "Safe — no action needed yet"
        }

        return jsonify({
            "item_name":               data.get("item_name", "Unknown"),
            "category":                cat,
            "risk_label":              LABELS[pred],
            "risk_score":              pred,
            "color":                   COLORS[pred],
            "days_until_expiry":       days_until_expiry,
            "projected_days_to_sell":  projected_days_to_sell,
            "probabilities": {
                "Low":    round(float(probs[0]), 4),
                "Medium": round(float(probs[1]), 4),
                "High":   round(float(probs[2]), 4),
            },
            "recommendation": rec_map[pred],
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 400

# ── Batch prediction ──────────────────────────────────────────────────────────
@app.route("/predict-batch", methods=["POST"])
def predict_batch():
    try:
        items = request.get_json(force=True).get("items", [])
        results = []
        for item in items:
            with app.test_request_context("/predict", method="POST", json=item):
                pass
            # call predict logic directly
            resp = app.test_client().post("/predict", json=item)
            results.append(resp.get_json())
        return jsonify({"results": results, "total": len(results)})
    except Exception as e:
        return jsonify({"error": str(e)}), 400


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    print(f"FoodBridge ML API → http://localhost:{port}")
    app.run(host="0.0.0.0", port=port, debug=False)
