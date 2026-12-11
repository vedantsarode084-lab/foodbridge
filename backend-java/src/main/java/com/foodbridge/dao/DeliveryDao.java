package com.foodbridge.dao;

import com.foodbridge.model.Delivery;

import java.sql.*;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/** All SQL for the `deliveries` table. */
public class DeliveryDao {

    private static final String COLUMNS = "id, donation_id, status, driver_name, vehicle_number, eta_minutes, updated_at";

    public long insert(Connection c, Delivery d) throws SQLException {
        String sql = "INSERT INTO deliveries (donation_id, status, driver_name, vehicle_number, eta_minutes) VALUES (?,?,?,?,?)";
        try (PreparedStatement ps = c.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            ps.setLong(1, d.donationId);
            ps.setString(2, d.status);
            ps.setString(3, d.driverName);
            ps.setString(4, d.vehicleNumber);
            ps.setInt(5, d.etaMinutes);
            ps.executeUpdate();
            try (ResultSet keys = ps.getGeneratedKeys()) {
                keys.next();
                return keys.getLong(1);
            }
        }
    }

    public Optional<Delivery> findById(Connection c, long id) throws SQLException {
        return findOne(c, "SELECT " + COLUMNS + " FROM deliveries WHERE id = ?", id);
    }

    public Optional<Delivery> findByDonationId(Connection c, long donationId) throws SQLException {
        return findOne(c, "SELECT " + COLUMNS + " FROM deliveries WHERE donation_id = ?", donationId);
    }

    /** Deliveries visible to one party: join to donations to filter by supermarket or NGO (null = all). */
    public List<Delivery> find(Connection c, Long supermarketId, Long ngoId) throws SQLException {
        StringBuilder sql = new StringBuilder(
                "SELECT dl.id, dl.donation_id, dl.status, dl.driver_name, dl.vehicle_number, dl.eta_minutes, dl.updated_at " +
                "FROM deliveries dl JOIN donations d ON d.id = dl.donation_id WHERE 1=1");
        List<Long> params = new ArrayList<>();
        if (supermarketId != null) { sql.append(" AND d.supermarket_id = ?"); params.add(supermarketId); }
        if (ngoId != null)         { sql.append(" AND d.ngo_id = ?");         params.add(ngoId); }
        sql.append(" ORDER BY dl.updated_at DESC, dl.id DESC");

        List<Delivery> out = new ArrayList<>();
        try (PreparedStatement ps = c.prepareStatement(sql.toString())) {
            for (int i = 0; i < params.size(); i++) ps.setLong(i + 1, params.get(i));
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) out.add(map(rs));
            }
        }
        return out;
    }

    public void updateStatus(Connection c, long id, String status) throws SQLException {
        try (PreparedStatement ps = c.prepareStatement("UPDATE deliveries SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?")) {
            ps.setString(1, status);
            ps.setLong(2, id);
            ps.executeUpdate();
        }
    }

    public void updateDetails(Connection c, long id, String driver, String vehicle, int eta) throws SQLException {
        String sql = "UPDATE deliveries SET driver_name = ?, vehicle_number = ?, eta_minutes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?";
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, driver);
            ps.setString(2, vehicle);
            ps.setInt(3, eta);
            ps.setLong(4, id);
            ps.executeUpdate();
        }
    }

    public void deleteByDonationId(Connection c, long donationId) throws SQLException {
        try (PreparedStatement ps = c.prepareStatement("DELETE FROM deliveries WHERE donation_id = ?")) {
            ps.setLong(1, donationId);
            ps.executeUpdate();
        }
    }

    private Optional<Delivery> findOne(Connection c, String sql, long param) throws SQLException {
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setLong(1, param);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? Optional.of(map(rs)) : Optional.empty();
            }
        }
    }

    private Delivery map(ResultSet rs) throws SQLException {
        Delivery d = new Delivery();
        d.id = rs.getLong("id");
        d.donationId = rs.getLong("donation_id");
        d.status = rs.getString("status");
        d.driverName = rs.getString("driver_name");
        d.vehicleNumber = rs.getString("vehicle_number");
        d.etaMinutes = rs.getInt("eta_minutes");
        d.updatedAt = rs.getTimestamp("updated_at").toLocalDateTime();
        return d;
    }
}
