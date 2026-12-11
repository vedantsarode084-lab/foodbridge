package com.foodbridge.service;

import com.foodbridge.config.Database;
import com.foodbridge.dao.InventoryDao;
import com.foodbridge.model.InventoryItem;
import com.foodbridge.model.User;
import com.foodbridge.util.ApiException;
import com.foodbridge.util.Json;
import com.google.gson.JsonObject;

import java.util.List;

public class InventoryService {
    private final InventoryDao dao = new InventoryDao();

    /** Supermarkets only see their own stock; admins may filter by supermarketId or see all. */
    public List<InventoryItem> list(User actor, Long supermarketId) {
        Long owner = actor.role.equals("supermarket") ? Long.valueOf(actor.id) : supermarketId;
        return Database.read(c -> dao.findAll(c, owner));
    }

    public List<InventoryItem> expiring(User actor, Long supermarketId, int days) {
        Long owner = actor.role.equals("supermarket") ? Long.valueOf(actor.id) : supermarketId;
        return Database.read(c -> dao.findExpiringWithin(c, owner, days));
    }

    public InventoryItem create(User actor, JsonObject body) {
        InventoryItem item = new InventoryItem();
        item.supermarketId = actor.id;
        fill(item, body);
        return Database.tx(c -> {
            item.id = dao.insert(c, item);
            item.refreshStatus();
            return item;
        });
    }

    public InventoryItem update(User actor, long id, JsonObject body) {
        return Database.tx(c -> {
            InventoryItem item = ownedItem(c, actor, id);
            if (dao.isInActiveDonation(c, id))
                throw ApiException.conflict("Item is part of an active donation and cannot be edited");
            fill(item, body);
            dao.update(c, item);
            item.refreshStatus();
            return item;
        });
    }

    public void delete(User actor, long id) {
        Database.tx(c -> {
            ownedItem(c, actor, id);
            if (dao.isInActiveDonation(c, id))
                throw ApiException.conflict("Item is part of an active donation and cannot be deleted");
            return dao.delete(c, id);
        });
    }

    // ----- helpers -----
    private InventoryItem ownedItem(java.sql.Connection c, User actor, long id) throws java.sql.SQLException {
        InventoryItem item = dao.findById(c, id).orElseThrow(() -> ApiException.notFound("Item not found"));
        if (item.supermarketId != actor.id) throw ApiException.forbidden("This item belongs to another supermarket");
        return item;
    }

    /** Copy + validate fields from the request body. */
    private void fill(InventoryItem item, JsonObject body) {
        item.itemName = Json.requireStr(body, "item_name");
        item.category = Json.requireStr(body, "category");
        Double qty = Json.dbl(body, "quantity");
        if (qty == null || qty <= 0) throw ApiException.badRequest("'quantity' must be greater than 0");
        item.quantity = qty;
        String unit = Json.str(body, "unit");
        item.unit = (unit == null || unit.isEmpty()) ? "kg" : unit;
        item.expiryDate = Json.date(body, "expiry_date");
        if (item.expiryDate == null) throw ApiException.badRequest("'expiry_date' is required");
    }
}
