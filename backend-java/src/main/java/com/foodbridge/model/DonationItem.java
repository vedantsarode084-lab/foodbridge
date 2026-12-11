package com.foodbridge.model;

/** One line of a donation (row of `donation_items`). */
public class DonationItem {
    public long id;
    public Long inventoryItemId;   // becomes null once the inventory row is removed after delivery
    public String itemName;
    public double quantity;
}
