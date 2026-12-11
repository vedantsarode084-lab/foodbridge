package com.foodbridge.config;

import com.foodbridge.util.ApiException;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.sql.Statement;

/**
 * Plain JDBC connection handling.
 *
 * Default  : embedded H2 file database (works with zero setup, MySQL compatibility mode).
 * MySQL    : set env vars  DB_URL=jdbc:mysql://localhost:3306/foodbridge  DB_USER=root  DB_PASSWORD=secret
 */
public final class Database {
    private Database() {}

    private static String url;
    private static String user;
    private static String password;

    @FunctionalInterface
    public interface SqlFunction<T, R> {
        R apply(T t) throws SQLException;
    }

    public static void init() {
        url = env("DB_URL", "jdbc:h2:file:./data/foodbridge;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1");
        user = env("DB_USER", "sa");
        password = env("DB_PASSWORD", "");
        runScript("/db/schema.sql");
        System.out.println("Database ready: " + url);
    }

    public static Connection getConnection() throws SQLException {
        return DriverManager.getConnection(url, user, password);
    }

    /** Run read-only code with a connection that is closed afterwards. */
    public static <R> R read(SqlFunction<Connection, R> work) {
        try (Connection c = getConnection()) {
            return work.apply(c);
        } catch (SQLException e) {
            throw new RuntimeException("Database error: " + e.getMessage(), e);
        }
    }

    /**
     * Run several statements as ONE transaction: all succeed (commit) or none (rollback).
     * Used for creating donations and completing deliveries.
     */
    public static <R> R tx(SqlFunction<Connection, R> work) {
        try (Connection c = getConnection()) {
            c.setAutoCommit(false);
            try {
                R result = work.apply(c);
                c.commit();
                return result;
            } catch (SQLException | RuntimeException e) {
                c.rollback();
                if (e instanceof ApiException ae) throw ae;
                if (e instanceof RuntimeException re) throw re;
                throw new RuntimeException("Database error: " + e.getMessage(), e);
            }
        } catch (SQLException e) {
            throw new RuntimeException("Database error: " + e.getMessage(), e);
        }
    }

    private static void runScript(String resource) {
        try (InputStream in = Database.class.getResourceAsStream(resource)) {
            if (in == null) throw new IllegalStateException("Missing resource " + resource);
            String sql = new String(in.readAllBytes(), StandardCharsets.UTF_8);
            StringBuilder cleaned = new StringBuilder();
            for (String line : sql.split("\n")) {
                if (!line.trim().startsWith("--")) cleaned.append(line).append('\n');
            }
            try (Connection c = getConnection(); Statement st = c.createStatement()) {
                for (String stmt : cleaned.toString().split(";\\s*\n")) {
                    if (!stmt.isBlank()) st.execute(stmt);
                }
            }
        } catch (IOException | SQLException e) {
            throw new IllegalStateException("Could not run " + resource + ": " + e.getMessage(), e);
        }
    }

    private static String env(String key, String fallback) {
        String v = System.getenv(key);
        return (v == null || v.isBlank()) ? fallback : v;
    }
}
