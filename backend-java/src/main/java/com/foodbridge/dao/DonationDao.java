package com.foodbridge.dao;

import com.foodbridge.model.Donation;
import com.foodbridge.model.DonationItem;

import java.sql.*;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

/** All SQL for `donations` and `donation_items`. */
public class DonationDao {

    private static final String COLUMNS =
            "id, supermarket_id, ngo_id, total_kg, status, scheduled_date, pickup_time, route_type, " +
            "estimated_time, distance_km, created_at";

    public long insert(Connection c, Donation d) throws SQLException {
        String sql = "INSERT INTO donations (supermarket_id, ngo_id, total_kg, status, scheduled_date, pickup_time, " +
                     "route_type, estimated_time, distance_km) VALUES (?,?,?,?,?,?,?,?,?)";
        long id;
        try (PreparedStatement ps = c.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            ps.setLong(1, d.supermarketId);
            ps.setLong(2, d.ngoId);
            ps.setDouble(3, d.totalKg);
            ps.setString(4, d.status);
            if (d.scheduledDate == null) ps.setNull(5, Types.DATE); else ps.setDate(5, Date.valueOf(d.scheduledDate));
            ps.setString(6, d.pickupTime);
            ps.setString(7, d.routeType);
            if (d.estimatedTime == null) ps.setNull(8, Types.INTEGER); else ps.setInt(8, d.estimatedTime);
            if (d.distanceKm == null) ps.setNull(9, Types.DECIMAL); else ps.setDouble(9, d.distanceKm);
            ps.executeUpdate();
            try (ResultSet keys = ps.getGeneratedKeys()) {
                keys.next();
                id = keys.getLong(1);
            }
        }
        // batch insert of the donation lines
        String itemSql = "INSERT INTO donation_items (donation_id, inventory_item_id, item_name, quantity) VALUES (?,?,?,?)";
        try (PreparedStatement ps = c.prepareStatement(itemSql)) {
            for (DonationItem it : d.items) {
                ps.setLong(1, id);
                if (it.inventoryItemId == null) ps.setNull(2, Types.BIGINT); else ps.setLong(2, it.inventoryItemId);
                ps.setString(3, it.itemName);
                ps.setDouble(4, it.quantity);
                ps.addBatch();
            }
            ps.executeBatch();
        }
        return id;
    }

    public Optional<Donation> findById(Connection c, long id) throws SQLException {
        try (PreparedStatement ps = c.prepareStatement("SELECT " + COLUMNS + " FROM donations WHERE id = ?")) {
            ps.setLong(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                if (!rs.next()) return Optional.empty();
                Donation d = map(rs);
                loadItems(c, d);
                return Optional.of(d);
            }
        }
    }

    /** Filter by supermarket and/or NGO; pass null for "no filter". Newest first. */
    public List<Donation> find(Connection c, Long supermarketId, Long ngoId) throws SQLException {
        StringBuilder sql = new StringBuilder("SELECT " + COLUMNS + " FROM donations WHERE 1=1");
        List<Long> params = new ArrayList<>();
        if (supermarketId != null) { sql.append(" AND supermarket_id = ?"); params.add(supermarketId); }
        if (ngoId != null)         { sql.append(" AND ngo_id = ?");         params.add(ngoId); }
        sql.append(" ORDER BY created_at DESC, id DESC");

        List<Donation> out = new ArrayList<>();
        try (PreparedStatement ps = c.prepareStatement(sql.toString())) {
            for (int i = 0; i < params.size(); i++) ps.setLong(i + 1, params.get(i));
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) out.add(map(rs));
            }
        }
        for (Donation d : out) loadItems(c, d);
        return out;
    }

    public void updateStatus(Connection c, long id, String status) throws SQLException {
        try (PreparedStatement ps = c.prepareStatement("UPDATE donations SET status = ? WHERE id = ?")) {
            ps.setString(1, status);
            ps.setLong(2, id);
            ps.executeUpdate();
        }
    }

    private void loadItems(Connection c, Donation d) throws SQLException {
        String sql = "SELECT id, inventory_item_id, item_name, quantity FROM donation_items WHERE donation_id = ? ORDER BY id";
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setLong(1, d.id);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    DonationItem it = new DonationItem();
                    it.id = rs.getLong("id");
                    long invId = rs.getLong("inventory_item_id");
                    it.inventoryItemId = rs.wasNull() ? null : invId;
                    it.itemName = rs.getString("item_name");
                    it.quantity = rs.getDouble("quantity");
                    d.items.add(it);
                }
            }
        }
        d.itemDetails = d.items.stream().map(i -> i.itemName + " (" + i.quantity + ")").collect(Collectors.joining(", "));
    }

    private Donation map(ResultSet rs) throws SQLException {
        Donation d = new Donation();
        d.id = rs.getLong("id");
        d.supermarketId = rs.getLong("supermarket_id");
        d.ngoId = rs.getLong("ngo_id");
        d.totalKg = rs.getDouble("total_kg");
        d.status = rs.getString("status");
        Date sd = rs.getDate("scheduled_date");
        d.scheduledDate = sd == null ? null : sd.toLocalDate();
        d.pickupTime = rs.getString("pickup_time");
        d.routeType = rs.getString("route_type");
        int et = rs.getInt("estimated_time");
        d.estimatedTime = rs.wasNull() ? null : et;
        double km = rs.getDouble("distance_km");
        d.distanceKm = rs.wasNull() ? null : km;
        d.createdAt = rs.getTimestamp("created_at").toLocalDateTime();
        return d;
    }
}
