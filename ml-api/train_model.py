import pandas as pd
import numpy as np
import pickle
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import seaborn as sns

from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.preprocessing   import LabelEncoder
from sklearn.metrics         import (classification_report, confusion_matrix,
                                     accuracy_score, f1_score)
from xgboost import XGBClassifier

# ── 1. Load dataset ──────────────────────────────────────────────────────────
df = pd.read_csv("/home/claude/ml_model/expiry_dataset.csv")
print("Loaded dataset:", df.shape)

# ── 2. Encode category ───────────────────────────────────────────────────────
le = LabelEncoder()
df["category_enc"] = le.fit_transform(df["category"])

FEATURES = [
    "category_enc",
    "quantity",
    "shelf_life_days",
    "days_since_received",
    "days_until_expiry",
    "daily_sale_rate",
    "day_of_week",
    "month",
    "projected_days_to_sell",
]
TARGET = "risk_label"

X = df[FEATURES]
y = df[TARGET]

# ── 3. Train / test split (80 / 20) ─────────────────────────────────────────
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)
print(f"Train: {X_train.shape[0]} samples  |  Test: {X_test.shape[0]} samples")

# ── 4. Train XGBoost ─────────────────────────────────────────────────────────
model = XGBClassifier(
    n_estimators    = 200,
    max_depth       = 6,
    learning_rate   = 0.1,
    subsample       = 0.8,
    colsample_bytree= 0.8,
    use_label_encoder=False,
    eval_metric     = "mlogloss",
    random_state    = 42,
)
model.fit(X_train, y_train)

# ── 5. Evaluate ───────────────────────────────────────────────────────────────
y_pred  = model.predict(X_test)
acc     = accuracy_score(y_test, y_pred)
f1      = f1_score(y_test, y_pred, average="weighted")

print("\n══════════════════════════════════")
print(f"  Accuracy  : {acc*100:.2f}%")
print(f"  F1 Score  : {f1:.4f}")
print("══════════════════════════════════")
print("\nClassification Report:")
print(classification_report(y_test, y_pred,
      target_names=["Low","Medium","High"]))

# 5-fold cross-validation
cv_scores = cross_val_score(model, X, y, cv=5, scoring="accuracy")
print(f"Cross-Validation Accuracy: {cv_scores.mean()*100:.2f}% ± {cv_scores.std()*100:.2f}%")

# ── 6. Confusion matrix plot ─────────────────────────────────────────────────
cm = confusion_matrix(y_test, y_pred)
fig, axes = plt.subplots(1, 2, figsize=(14, 5))

sns.heatmap(cm, annot=True, fmt="d", cmap="Greens",
            xticklabels=["Low","Medium","High"],
            yticklabels=["Low","Medium","High"],
            ax=axes[0])
axes[0].set_title("Confusion Matrix", fontsize=14, fontweight="bold")
axes[0].set_ylabel("Actual")
axes[0].set_xlabel("Predicted")

# ── 7. Feature importance plot ───────────────────────────────────────────────
importances = pd.Series(model.feature_importances_, index=FEATURES).sort_values()
colors = ["#10B981" if v > importances.median() else "#6B7280" for v in importances]
importances.plot(kind="barh", ax=axes[1], color=colors)
axes[1].set_title("Feature Importance", fontsize=14, fontweight="bold")
axes[1].set_xlabel("Importance Score")

plt.suptitle("FoodBridge — XGBoost Expiry Risk Prediction", fontsize=15,
             fontweight="bold", color="#085041", y=1.01)
plt.tight_layout()
plt.savefig("/home/claude/ml_model/model_evaluation.png", dpi=150, bbox_inches="tight")
print("\nEvaluation chart saved → model_evaluation.png")

# ── 8. Save model + encoder ──────────────────────────────────────────────────
with open("/home/claude/ml_model/expiry_model.pkl", "wb") as f:
    pickle.dump({"model": model, "encoder": le, "features": FEATURES}, f)
print("Model saved → expiry_model.pkl")

# ── 9. Quick live prediction demo ────────────────────────────────────────────
print("\n── Live Prediction Demo ──────────────────────")
test_items = [
    {"item":"Bread",       "cat":"Bakery",    "qty":80,  "shelf":5,  "recv":3, "rate":10, "dow":1, "m":9},
    {"item":"Milk",        "cat":"Dairy",     "qty":10,  "shelf":7,  "recv":1, "rate":20, "dow":3, "m":4},
    {"item":"Frozen Pizza","cat":"Frozen",    "qty":5,   "shelf":180,"recv":2, "rate":1,  "dow":0, "m":2},
    {"item":"Chicken",     "cat":"Meat",      "qty":50,  "shelf":4,  "recv":2, "rate":5,  "dow":5, "m":7},
    {"item":"Orange Juice","cat":"Beverages", "qty":100, "shelf":60, "recv":5, "rate":8,  "dow":2, "m":6},
]
labels = {0:"🟢 Low", 1:"🟡 Medium", 2:"🔴 High"}

for t in test_items:
    cat_enc = le.transform([t["cat"]])[0]
    due     = t["shelf"] - t["recv"]
    proj    = round(t["qty"] / t["rate"], 2)
    row     = [[cat_enc, t["qty"], t["shelf"], t["recv"], due,
                t["rate"], t["dow"], t["m"], proj]]
    pred    = model.predict(row)[0]
    prob    = model.predict_proba(row)[0]
    print(f"  {t['item']:<15} → {labels[pred]}  "
          f"(Low:{prob[0]:.0%}  Med:{prob[1]:.0%}  High:{prob[2]:.0%})")

print("\nAll done ✓")
