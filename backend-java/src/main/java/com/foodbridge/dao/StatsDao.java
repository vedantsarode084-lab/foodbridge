package com.foodbridge.dao;

import java.sql.*;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.ArrayList;
import java.util.Map;

/** Reporting queries (GROUP BY, SUM, JOIN, LIMIT) for the admin dashboard. See db/queries.sql. */
public class StatsDao {

    public Map<String, Long> countUsersByRole(Connection c) throws SQLException {
        return countMap(c, "SELECT role, COUNT(*) FROM users GROUP BY role ORDER BY role");
    }

    public Map<String, Long> countDonationsByStatus(Connection c) throws SQLException {
        return countMap(c, "SELECT status, COUNT(*) FROM donations GROUP BY status ORDER BY status");
    }

    public double totalKgDelivered(Connection c) throws SQLException {
        try (Statement st = c.createStatement();
             ResultSet rs = st.executeQuery("SELECT COALESCE(SUM(total_kg), 0) FROM donations WHERE status = 'delivered'")) {
            rs.next();
            return rs.getDouble(1);
        }
    }

    public long totalMealsServed(Connection c) throws SQLException {
        try (Statement st = c.createStatement();
             ResultSet rs = st.executeQuery("SELECT COALESCE(SUM(meals_served), 0) FROM users WHERE role = 'ngo'")) {
            rs.next();
            return rs.getLong(1);
        }
    }

    /** Top donors by kg delivered. */
    public List<Map<String, Object>> topDonors(Connection c, int limit) throws SQLException {
        String sql = "SELECT u.org_name, SUM(d.total_kg) AS kg_donated, COUNT(*) AS donations " +
                     "FROM donations d JOIN users u ON u.id = d.supermarket_id " +
                     "WHERE d.status = 'delivered' GROUP BY u.id, u.org_name ORDER BY kg_donated DESC LIMIT ?";
        List<Map<String, Object>> out = new ArrayList<>();
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setInt(1, limit);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("org_name", rs.getString("org_name"));
                    row.put("kg_donated", rs.getDouble("kg_donated"));
                    row.put("donations", rs.getLong("donations"));
                    out.add(row);
                }
            }
        }
        return out;
    }

    private Map<String, Long> countMap(Connection c, String sql) throws SQLException {
        Map<String, Long> m = new LinkedHashMap<>();
        try (Statement st = c.createStatement(); ResultSet rs = st.executeQuery(sql)) {
            while (rs.next()) m.put(rs.getString(1), rs.getLong(2));
        }
        return m;
    }
}
