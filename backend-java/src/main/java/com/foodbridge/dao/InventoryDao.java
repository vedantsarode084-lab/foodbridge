package com.foodbridge.dao;

import com.foodbridge.model.InventoryItem;

import java.sql.*;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/** All SQL for the `inventory_items` table. */
public class InventoryDao {

    private static final String COLUMNS = "id, supermarket_id, item_name, category, quantity, unit, expiry_date";

    public long insert(Connection c, InventoryItem i) throws SQLException {
        String sql = "INSERT INTO inventory_items (supermarket_id, item_name, category, quantity, unit, expiry_date) " +
                     "VALUES (?,?,?,?,?,?)";
        try (PreparedStatement ps = c.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            ps.setLong(1, i.supermarketId);
            ps.setString(2, i.itemName);
            ps.setString(3, i.category);
            ps.setDouble(4, i.quantity);
            ps.setString(5, i.unit);
            ps.setDate(6, Date.valueOf(i.expiryDate));
            ps.executeUpdate();
            try (ResultSet keys = ps.getGeneratedKeys()) {
                keys.next();
                return keys.getLong(1);
            }
        }
    }

    public Optional<InventoryItem> findById(Connection c, long id) throws SQLException {
        try (PreparedStatement ps = c.prepareStatement("SELECT " + COLUMNS + " FROM inventory_items WHERE id = ?")) {
            ps.setLong(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? Optional.of(map(rs)) : Optional.empty();
            }
        }
    }

    /** supermarketId == null returns everything (admin). Soonest expiry first. */
    public List<InventoryItem> findAll(Connection c, Long supermarketId) throws SQLException {
        String sql = "SELECT " + COLUMNS + " FROM inventory_items" +
                     (supermarketId == null ? "" : " WHERE supermarket_id = ?") + " ORDER BY expiry_date, item_name";
        return list(c, sql, supermarketId == null ? null : new Object[]{supermarketId});
    }

    /** Items that expire within the next `days` days (including already expired). */
    public List<InventoryItem> findExpiringWithin(Connection c, Long supermarketId, int days) throws SQLException {
        String sql = "SELECT " + COLUMNS + " FROM inventory_items WHERE expiry_date <= ?" +
                     (supermarketId == null ? "" : " AND supermarket_id = ?") + " ORDER BY expiry_date";
        Object[] params = supermarketId == null
                ? new Object[]{Date.valueOf(LocalDate.now().plusDays(days))}
                : new Object[]{Date.valueOf(LocalDate.now().plusDays(days)), supermarketId};
        return list(c, sql, params);
    }

    public boolean update(Connection c, InventoryItem i) throws SQLException {
        String sql = "UPDATE inventory_items SET item_name = ?, category = ?, quantity = ?, unit = ?, expiry_date = ? WHERE id = ?";
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, i.itemName);
            ps.setString(2, i.category);
            ps.setDouble(3, i.quantity);
            ps.setString(4, i.unit);
            ps.setDate(5, Date.valueOf(i.expiryDate));
            ps.setLong(6, i.id);
            return ps.executeUpdate() > 0;
        }
    }

    public boolean delete(Connection c, long id) throws SQLException {
        try (PreparedStatement ps = c.prepareStatement("DELETE FROM inventory_items WHERE id = ?")) {
            ps.setLong(1, id);
            return ps.executeUpdate() > 0;
        }
    }

    /** True if the item is already inside a donation that is still in progress. */
    public boolean isInActiveDonation(Connection c, long itemId) throws SQLException {
        String sql = "SELECT COUNT(*) FROM donation_items di JOIN donations d ON d.id = di.donation_id " +
                     "WHERE di.inventory_item_id = ? AND d.status NOT IN ('cancelled','delivered','partial_delivery')";
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setLong(1, itemId);
            try (ResultSet rs = ps.executeQuery()) {
                rs.next();
                return rs.getLong(1) > 0;
            }
        }
    }

    private List<InventoryItem> list(Connection c, String sql, Object[] params) throws SQLException {
        List<InventoryItem> out = new ArrayList<>();
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            if (params != null) for (int i = 0; i < params.length; i++) ps.setObject(i + 1, params[i]);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) out.add(map(rs));
            }
        }
        return out;
    }

    private InventoryItem map(ResultSet rs) throws SQLException {
        InventoryItem i = new InventoryItem();
        i.id = rs.getLong("id");
        i.supermarketId = rs.getLong("supermarket_id");
        i.itemName = rs.getString("item_name");
        i.category = rs.getString("category");
        i.quantity = rs.getDouble("quantity");
        i.unit = rs.getString("unit");
        i.expiryDate = rs.getDate("expiry_date").toLocalDate();
        i.refreshStatus();
        return i;
    }
}
