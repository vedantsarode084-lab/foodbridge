package com.foodbridge.model;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

/** Row of the `inventory_items` table. The `status` is calculated, not stored. */
public class InventoryItem {
    public long id;
    public long supermarketId;
    public String itemName;
    public String category;
    public double quantity;
    public String unit;
    public LocalDate expiryDate;
    public String status;        // critical | near_expiry | fresh

    /** Same rule as calculateItemStatus() in frontend/src/utils/storage.ts */
    public void refreshStatus() {
        long days = ChronoUnit.DAYS.between(LocalDate.now(), expiryDate);
        if (days <= 2) status = "critical";
        else if (days <= 5) status = "near_expiry";
        else status = "fresh";
    }
}
