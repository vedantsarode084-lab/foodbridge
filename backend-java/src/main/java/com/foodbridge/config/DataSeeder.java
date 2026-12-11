package com.foodbridge.config;

import com.foodbridge.dao.InventoryDao;
import com.foodbridge.dao.UserDao;
import com.foodbridge.model.InventoryItem;
import com.foodbridge.model.User;
import com.foodbridge.util.PasswordHasher;

import java.time.LocalDate;

/** Inserts the same demo users and stock as frontend/src/utils/storage.ts (only on an empty database). */
public final class DataSeeder {
    private DataSeeder() {}

    public static void seedIfEmpty() {
        UserDao users = new UserDao();
        InventoryDao inventory = new InventoryDao();

        Database.tx(c -> {
            if (users.count(c) > 0) return null;

            String pw = PasswordHasher.hash("password123");
            users.insert(c, user("freshmart@example.com", pw, "supermarket", "Fresh Mart Nagpur", "Sitabuldi, Nagpur", "9823456701", 21.1466, 79.0810, null, 0));
            users.insert(c, user("dailyneeds@example.com", pw, "supermarket", "Daily Needs", "Dharampeth, Nagpur", "9823456702", 21.1355, 79.0756, null, 0));
            users.insert(c, user("bakeryplus@example.com", pw, "supermarket", "Bakery Plus", "Ramdaspeth, Nagpur", "9823456703", 21.1432, 79.0897, null, 0));
            users.insert(c, user("roti@example.com", pw, "ngo", "Roti Foundation", "Gandhi Nagar, Nagpur", "9823456704", 21.1523, 79.0935, 200, 3200));
            users.insert(c, user("foodbank@example.com", pw, "ngo", "Nagpur Food Bank", "Kamptee Road, Nagpur", "9823456705", 21.1678, 79.1023, 150, 2100));
            users.insert(c, user("aahar@example.com", pw, "ngo", "Aahar Seva Trust", "Wathoda, Nagpur", "9823456706", 21.1089, 79.1234, 100, 1500));
            users.insert(c, user("admin@foodbridge.com", pw, "admin", "FoodBridge Admin", null, null, null, null, null, 0));

            // stock for Fresh Mart (user id 1), expiry dates relative to today
            inventory.insert(c, item(1, "Whole Wheat Bread", "Bakery", 15, "kg", 1));
            inventory.insert(c, item(1, "Full Cream Milk", "Dairy", 20, "liters", 2));
            inventory.insert(c, item(1, "Fresh Paneer", "Dairy", 8, "kg", 3));
            inventory.insert(c, item(1, "Mixed Vegetables", "Produce", 25, "kg", 4));
            inventory.insert(c, item(1, "Curd", "Dairy", 12, "kg", 5));
            inventory.insert(c, item(1, "Fruit Cake", "Bakery", 6, "kg", 10));
            // a little stock for the other two supermarkets
            inventory.insert(c, item(2, "Tomatoes", "Produce", 18, "kg", 3));
            inventory.insert(c, item(2, "Packaged Rice", "Grains", 40, "kg", 60));
            inventory.insert(c, item(3, "Croissants", "Bakery", 9, "kg", 1));
            inventory.insert(c, item(3, "Buns", "Bakery", 14, "kg", 2));
            System.out.println("Seeded demo data (password for every demo user: password123)");
            return null;
        });
    }

    private static User user(String email, String hash, String role, String org, String address, String contact,
                             Double lat, Double lon, Integer capacity, int meals) {
        User u = new User();
        u.email = email; u.passwordHash = hash; u.role = role; u.orgName = org; u.address = address;
        u.contact = contact; u.isVerified = true; u.isActive = true; u.latitude = lat; u.longitude = lon;
        u.capacityKg = capacity; u.mealsServed = meals;
        return u;
    }

    private static InventoryItem item(long supermarketId, String name, String category, double qty, String unit, int daysToExpiry) {
        InventoryItem i = new InventoryItem();
        i.supermarketId = supermarketId; i.itemName = name; i.category = category; i.quantity = qty;
        i.unit = unit; i.expiryDate = LocalDate.now().plusDays(daysToExpiry);
        return i;
    }
}
