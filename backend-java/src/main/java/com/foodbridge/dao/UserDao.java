package com.foodbridge.dao;

import com.foodbridge.model.User;

import java.math.BigDecimal;
import java.sql.*;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/** All SQL for the `users` table. */
public class UserDao {

    private static final String COLUMNS =
            "id, email, password_hash, role, org_name, address, contact, is_verified, is_active, " +
            "latitude, longitude, capacity_kg, meals_served";

    public long insert(Connection c, User u) throws SQLException {
        String sql = "INSERT INTO users (email, password_hash, role, org_name, address, contact, " +
                     "is_verified, is_active, latitude, longitude, capacity_kg, meals_served) " +
                     "VALUES (?,?,?,?,?,?,?,?,?,?,?,?)";
        try (PreparedStatement ps = c.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            ps.setString(1, u.email);
            ps.setString(2, u.passwordHash);
            ps.setString(3, u.role);
            ps.setString(4, u.orgName);
            ps.setString(5, u.address);
            ps.setString(6, u.contact);
            ps.setBoolean(7, u.isVerified);
            ps.setBoolean(8, u.isActive);
            setDouble(ps, 9, u.latitude);
            setDouble(ps, 10, u.longitude);
            if (u.capacityKg == null) ps.setNull(11, Types.INTEGER); else ps.setInt(11, u.capacityKg);
            ps.setInt(12, u.mealsServed == null ? 0 : u.mealsServed);
            ps.executeUpdate();
            try (ResultSet keys = ps.getGeneratedKeys()) {
                keys.next();
                return keys.getLong(1);
            }
        }
    }

    public Optional<User> findById(Connection c, long id) throws SQLException {
        try (PreparedStatement ps = c.prepareStatement("SELECT " + COLUMNS + " FROM users WHERE id = ?")) {
            ps.setLong(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? Optional.of(map(rs)) : Optional.empty();
            }
        }
    }

    public Optional<User> findByEmail(Connection c, String email) throws SQLException {
        try (PreparedStatement ps = c.prepareStatement("SELECT " + COLUMNS + " FROM users WHERE LOWER(email) = LOWER(?)")) {
            ps.setString(1, email);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? Optional.of(map(rs)) : Optional.empty();
            }
        }
    }

    public List<User> findAll(Connection c) throws SQLException {
        return query(c, "SELECT " + COLUMNS + " FROM users ORDER BY id", null);
    }

    public List<User> findByRole(Connection c, String role) throws SQLException {
        return query(c, "SELECT " + COLUMNS + " FROM users WHERE role = ? AND is_active = TRUE ORDER BY org_name", role);
    }

    public long count(Connection c) throws SQLException {
        try (Statement st = c.createStatement(); ResultSet rs = st.executeQuery("SELECT COUNT(*) FROM users")) {
            rs.next();
            return rs.getLong(1);
        }
    }

    public boolean setVerified(Connection c, long id, boolean verified) throws SQLException {
        return update(c, "UPDATE users SET is_verified = ? WHERE id = ?", verified, id);
    }

    public boolean setActive(Connection c, long id, boolean active) throws SQLException {
        return update(c, "UPDATE users SET is_active = ? WHERE id = ?", active, id);
    }

    /** Adds to the running total of meals an NGO has served. */
    public void addMeals(Connection c, long ngoId, int meals) throws SQLException {
        try (PreparedStatement ps = c.prepareStatement("UPDATE users SET meals_served = meals_served + ? WHERE id = ?")) {
            ps.setInt(1, meals);
            ps.setLong(2, ngoId);
            ps.executeUpdate();
        }
    }

    // ---------- helpers ----------
    private List<User> query(Connection c, String sql, String param) throws SQLException {
        List<User> list = new ArrayList<>();
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            if (param != null) ps.setString(1, param);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) list.add(map(rs));
            }
        }
        return list;
    }

    private boolean update(Connection c, String sql, boolean flag, long id) throws SQLException {
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setBoolean(1, flag);
            ps.setLong(2, id);
            return ps.executeUpdate() > 0;
        }
    }

    private static void setDouble(PreparedStatement ps, int idx, Double v) throws SQLException {
        if (v == null) ps.setNull(idx, Types.DECIMAL); else ps.setBigDecimal(idx, BigDecimal.valueOf(v));
    }

    private User map(ResultSet rs) throws SQLException {
        User u = new User();
        u.id = rs.getLong("id");
        u.email = rs.getString("email");
        u.passwordHash = rs.getString("password_hash");
        u.role = rs.getString("role");
        u.orgName = rs.getString("org_name");
        u.address = rs.getString("address");
        u.contact = rs.getString("contact");
        u.isVerified = rs.getBoolean("is_verified");
        u.isActive = rs.getBoolean("is_active");
        BigDecimal lat = rs.getBigDecimal("latitude");
        BigDecimal lon = rs.getBigDecimal("longitude");
        u.latitude = lat == null ? null : lat.doubleValue();
        u.longitude = lon == null ? null : lon.doubleValue();
        int cap = rs.getInt("capacity_kg");
        u.capacityKg = rs.wasNull() ? null : cap;
        u.mealsServed = rs.getInt("meals_served");
        return u;
    }
}
