package com.foodbridge.dao;

import com.foodbridge.model.Notification;

import java.sql.*;
import java.util.ArrayList;
import java.util.List;

/** All SQL for the `notifications` table. */
public class NotificationDao {

    public void insert(Connection c, long userId, String message, String type) throws SQLException {
        try (PreparedStatement ps = c.prepareStatement("INSERT INTO notifications (user_id, message, type) VALUES (?,?,?)")) {
            ps.setLong(1, userId);
            ps.setString(2, message);
            ps.setString(3, type);
            ps.executeUpdate();
        }
    }

    public List<Notification> findByUser(Connection c, long userId) throws SQLException {
        List<Notification> out = new ArrayList<>();
        String sql = "SELECT id, user_id, message, type, is_read, created_at FROM notifications " +
                     "WHERE user_id = ? ORDER BY created_at DESC, id DESC";
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setLong(1, userId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    Notification n = new Notification();
                    n.id = rs.getLong("id");
                    n.userId = rs.getLong("user_id");
                    n.message = rs.getString("message");
                    n.type = rs.getString("type");
                    n.read = rs.getBoolean("is_read");
                    n.createdAt = rs.getTimestamp("created_at").toLocalDateTime();
                    out.add(n);
                }
            }
        }
        return out;
    }

    public int markAllRead(Connection c, long userId) throws SQLException {
        try (PreparedStatement ps = c.prepareStatement("UPDATE notifications SET is_read = TRUE WHERE user_id = ? AND is_read = FALSE")) {
            ps.setLong(1, userId);
            return ps.executeUpdate();
        }
    }
}
