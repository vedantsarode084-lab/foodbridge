package com.foodbridge.web;

import com.foodbridge.service.*;
import com.foodbridge.util.Json;

import java.util.Map;

/** Every REST endpoint of the FoodBridge API in one place. */
public final class Routes {
    private Routes() {}

    public static void register(Router r, AuthService auth) {
        UserService users = new UserService();
        InventoryService inventory = new InventoryService();
        DonationService donations = new DonationService();
        DeliveryService deliveries = new DeliveryService();
        NotificationService notifications = new NotificationService();
        StatsService stats = new StatsService();

        // ---------- public ----------
        r.pub("GET", "/api/health", ctx -> Map.of("status", "FoodBridge Java API is running"));
        r.pub("POST", "/api/auth/register", ctx -> { ctx.status = 201; return auth.register(ctx.body); });
        r.pub("POST", "/api/auth/login", ctx -> auth.login(ctx.body));

        // ---------- auth ----------
        r.secure("POST", "/api/auth/logout", ctx -> { auth.logout(ctx.token); return null; });
        r.secure("GET", "/api/auth/me", ctx -> ctx.user);

        // ---------- users (admin) / NGOs ----------
        r.secure("GET", "/api/users", ctx -> users.listAll(), "admin");
        r.secure("PUT", "/api/users/{id}/verify",
                ctx -> users.setVerified(ctx.pathLong("id"), !"false".equals(Json.str(ctx.body, "verified"))), "admin");
        r.secure("PUT", "/api/users/{id}/active",
                ctx -> users.setActive(ctx.pathLong("id"), !"false".equals(Json.str(ctx.body, "active"))), "admin");
        r.secure("GET", "/api/ngos/nearby",
                ctx -> users.nearbyNgos(ctx.queryDouble("lat"), ctx.queryDouble("lng")), "supermarket", "admin");

        // ---------- inventory ----------
        r.secure("GET", "/api/inventory", ctx -> inventory.list(ctx.user, ctx.queryLong("supermarketId")), "supermarket", "admin");
        r.secure("GET", "/api/inventory/expiring", ctx -> {
            Long days = ctx.queryLong("days");
            return inventory.expiring(ctx.user, ctx.queryLong("supermarketId"), days == null ? 5 : days.intValue());
        }, "supermarket", "admin");
        r.secure("POST", "/api/inventory", ctx -> { ctx.status = 201; return inventory.create(ctx.user, ctx.body); }, "supermarket");
        r.secure("PUT", "/api/inventory/{id}", ctx -> inventory.update(ctx.user, ctx.pathLong("id"), ctx.body), "supermarket");
        r.secure("DELETE", "/api/inventory/{id}", ctx -> { inventory.delete(ctx.user, ctx.pathLong("id")); return null; }, "supermarket");

        // ---------- donations ----------
        r.secure("GET", "/api/donations", ctx -> donations.list(ctx.user));
        r.secure("GET", "/api/donations/{id}", ctx -> donations.get(ctx.user, ctx.pathLong("id")));
        r.secure("POST", "/api/donations", ctx -> { ctx.status = 201; return donations.create(ctx.user, ctx.body); }, "supermarket");
        r.secure("PUT", "/api/donations/{id}/status",
                ctx -> donations.updateStatus(ctx.user, ctx.pathLong("id"), Json.str(ctx.body, "status")));

        // ---------- deliveries ----------
        r.secure("GET", "/api/deliveries", ctx -> deliveries.list(ctx.user));
        r.secure("PUT", "/api/deliveries/{id}", ctx -> deliveries.updateDetails(ctx.user, ctx.pathLong("id"), ctx.body),
                "supermarket", "admin");

        // ---------- notifications ----------
        r.secure("GET", "/api/notifications", ctx -> notifications.list(ctx.user));
        r.secure("PUT", "/api/notifications/read", ctx -> { notifications.markAllRead(ctx.user); return null; });

        // ---------- admin dashboard ----------
        r.secure("GET", "/api/stats", ctx -> stats.adminDashboard(), "admin");
    }
}
