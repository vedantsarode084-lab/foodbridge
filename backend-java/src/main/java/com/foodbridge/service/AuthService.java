package com.foodbridge.service;

import com.foodbridge.config.Database;
import com.foodbridge.dao.UserDao;
import com.foodbridge.model.User;
import com.foodbridge.util.ApiException;
import com.foodbridge.util.Json;
import com.foodbridge.util.PasswordHasher;
import com.google.gson.JsonObject;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/** Registration, login and a simple in-memory session token store. */
public class AuthService {
    private final UserDao users = new UserDao();
    /** token -> user id. (A real production app would use JWT or a sessions table.) */
    private final Map<String, Long> sessions = new ConcurrentHashMap<>();

    public User register(JsonObject body) {
        String email = Json.requireStr(body, "email").toLowerCase();
        String password = Json.requireStr(body, "password");
        String role = Json.requireStr(body, "role");
        String orgName = Json.requireStr(body, "org_name");

        if (!email.matches("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$")) throw ApiException.badRequest("Invalid email address");
        if (password.length() < 6) throw ApiException.badRequest("Password must be at least 6 characters");
        if (!role.equals("supermarket") && !role.equals("ngo"))
            throw ApiException.badRequest("role must be 'supermarket' or 'ngo'");

        return Database.tx(c -> {
            if (users.findByEmail(c, email).isPresent()) throw ApiException.conflict("Email already registered");
            User u = new User();
            u.email = email;
            u.passwordHash = PasswordHasher.hash(password);
            u.role = role;
            u.orgName = orgName;
            u.address = Json.str(body, "address");
            u.contact = Json.str(body, "contact");
            u.latitude = Json.dbl(body, "latitude");
            u.longitude = Json.dbl(body, "longitude");
            u.capacityKg = Json.integer(body, "capacity_kg");
            u.isVerified = false;            // an admin must approve new organisations
            u.mealsServed = 0;
            u.id = users.insert(c, u);
            return u;
        });
    }

    /** Returns token + user. */
    public Map<String, Object> login(JsonObject body) {
        String email = Json.requireStr(body, "email");
        String password = Json.requireStr(body, "password");

        User u = Database.read(c -> users.findByEmail(c, email)).orElse(null);
        if (u == null || !PasswordHasher.matches(password, u.passwordHash))
            throw ApiException.unauthorized("Invalid email or password");
        if (!u.isActive) throw ApiException.forbidden("Account is deactivated");
        if (!u.isVerified) throw ApiException.forbidden("Account is waiting for admin verification");

        String token = UUID.randomUUID().toString();
        sessions.put(token, u.id);
        return Map.of("token", token, "user", u);
    }

    public void logout(String token) { sessions.remove(token); }

    /** Resolve a bearer token to a user, or null if not logged in. */
    public User authenticate(String token) {
        if (token == null) return null;
        Long id = sessions.get(token);
        if (id == null) return null;
        return Database.read(c -> users.findById(c, id)).filter(u -> u.isActive).orElse(null);
    }
}
