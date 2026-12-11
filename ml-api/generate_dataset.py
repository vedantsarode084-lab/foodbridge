import pandas as pd
import numpy as np
import random

np.random.seed(42)
random.seed(42)

# ── Config ──────────────────────────────────────────────────────────────────
N = 1000   # total records

CATEGORIES = {
    "Dairy":      {"shelf_life": (5,  14), "sale_rate": (5, 30)},
    "Bakery":     {"shelf_life": (2,   7), "sale_rate": (8, 40)},
    "Vegetables": {"shelf_life": (3,  10), "sale_rate": (4, 25)},
    "Meat":       {"shelf_life": (2,   7), "sale_rate": (3, 20)},
    "Beverages":  {"shelf_life": (30, 90), "sale_rate": (5, 35)},
    "Snacks":     {"shelf_life": (30,180), "sale_rate": (2, 20)},
    "Frozen":     {"shelf_life": (60,365), "sale_rate": (1, 10)},
    "Fruits":     {"shelf_life": (3,   8), "sale_rate": (6, 30)},
}

ITEMS = {
    "Dairy":      ["Milk","Yoghurt","Cheese","Butter","Cream","Paneer"],
    "Bakery":     ["Bread","Buns","Croissant","Cake","Muffin","Cookies"],
    "Vegetables": ["Spinach","Tomatoes","Carrots","Capsicum","Onions","Potatoes"],
    "Meat":       ["Chicken","Mutton","Fish","Eggs","Sausages"],
    "Beverages":  ["Orange Juice","Apple Juice","Energy Drink","Lassi","Coconut Water"],
    "Snacks":     ["Chips","Biscuits","Namkeen","Popcorn","Protein Bar"],
    "Frozen":     ["Frozen Peas","Ice Cream","Frozen Pizza","Frozen Corn"],
    "Fruits":     ["Apples","Bananas","Grapes","Strawberries","Mangoes"],
}

rows = []
for i in range(N):
    cat    = random.choice(list(CATEGORIES.keys()))
    cfg    = CATEGORIES[cat]
    item   = random.choice(ITEMS[cat])

    shelf_life        = random.randint(*cfg["shelf_life"])
    days_since_recv   = random.randint(0, max(1, shelf_life - 1))
    days_until_expiry = shelf_life - days_since_recv
    days_until_expiry = max(0, days_until_expiry)

    quantity          = random.randint(5, 120)
    daily_sale_rate   = round(random.uniform(*cfg["sale_rate"]), 2)

    # seasonal modifier (summer sells more beverages etc.)
    month             = random.randint(1, 12)
    seasonal_factor   = 1.0
    if cat == "Beverages" and month in [4,5,6,7]: seasonal_factor = 1.4
    if cat == "Frozen"    and month in [4,5,6,7]: seasonal_factor = 1.3
    if cat == "Bakery"    and month in [11,12,1]:  seasonal_factor = 1.2

    adj_sale_rate     = daily_sale_rate * seasonal_factor
    day_of_week       = random.randint(0, 6)   # Mon=0 Sun=6

    # weekend bump
    if day_of_week in [5, 6]: adj_sale_rate *= 1.2

    # projected days to sell all stock
    projected_days_to_sell = quantity / adj_sale_rate if adj_sale_rate > 0 else 9999

    # ── Label logic ──────────────────────────────────────────────────────────
    # High:   will NOT sell before expiry
    # Medium: will sell just in time (within 20% margin)
    # Low:    will sell well before expiry
    margin = days_until_expiry * 0.80

    if projected_days_to_sell > days_until_expiry:
        risk = 2   # High
    elif projected_days_to_sell > margin:
        risk = 1   # Medium
    else:
        risk = 0   # Low

    # add a little noise (real world is messy)
    if random.random() < 0.04:
        risk = random.choice([0, 1, 2])

    rows.append({
        "item_name":            item,
        "category":             cat,
        "quantity":             quantity,
        "shelf_life_days":      shelf_life,
        "days_since_received":  days_since_recv,
        "days_until_expiry":    days_until_expiry,
        "daily_sale_rate":      round(adj_sale_rate, 2),
        "day_of_week":          day_of_week,
        "month":                month,
        "projected_days_to_sell": round(projected_days_to_sell, 2),
        "risk_label":           risk,       # 0=Low 1=Medium 2=High
    })

df = pd.DataFrame(rows)

# label distribution
dist = df["risk_label"].value_counts().sort_index()
print("Dataset shape:", df.shape)
print("\nLabel distribution:")
print(f"  Low    (0): {dist.get(0,0)} ({dist.get(0,0)/N*100:.1f}%)")
print(f"  Medium (1): {dist.get(1,0)} ({dist.get(1,0)/N*100:.1f}%)")
print(f"  High   (2): {dist.get(2,0)} ({dist.get(2,0)/N*100:.1f}%)")

df.to_csv("/home/claude/ml_model/expiry_dataset.csv", index=False)
print("\nDataset saved → expiry_dataset.csv")
print(df.head(10).to_string())
