package com.foodbridge.service;

import com.foodbridge.config.Database;
import com.foodbridge.dao.*;
import com.foodbridge.model.*;
import com.foodbridge.util.ApiException;
import com.foodbridge.util.GeoUtil;
import com.foodbridge.util.Json;
import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;

import java.sql.Connection;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.*;

/**
 * Core business logic of FoodBridge: a supermarket donates near-expiry stock to an NGO.
 *
 * Lifecycle:  pending -> confirmed -> awaiting_pickup -> picked_up -> in_transit -> delivered
 *             (cancelled / delayed / partial_delivery are the side exits)
 */
public class DonationService {
    private final DonationDao donations = new DonationDao();
    private final InventoryDao inventory = new InventoryDao();
    private final DeliveryDao deliveries = new DeliveryDao();
    private final UserDao users = new UserDao();
    private final NotificationDao notifications = new NotificationDao();

    /** Allowed next statuses for each current status. */
    private static final Map<String, Set<String>> TRANSITIONS = Map.of(
            "pending",         Set.of("confirmed", "cancelled"),
            "confirmed",       Set.of("awaiting_pickup", "cancelled"),
            "awaiting_pickup", Set.of("picked_up", "cancelled"),
            "picked_up",       Set.of("in_transit"),
            "in_transit",      Set.of("delivered", "delayed", "partial_delivery"),
            "delayed",         Set.of("in_transit", "delivered"),
            "delivered",       Set.of(),
            "cancelled",       Set.of(),
            "partial_delivery", Set.of());

    private static final double MEALS_PER_KG = 2.0;
    private static final double AVG_SPEED_KMH = 30.0;

    // ------------------------------------------------------------------ reads
    public List<Donation> list(User actor) {
        Long supermarket = actor.role.equals("supermarket") ? Long.valueOf(actor.id) : null;
        Long ngo = actor.role.equals("ngo") ? Long.valueOf(actor.id) : null;
        return Database.read(c -> donations.find(c, supermarket, ngo));
    }

    public Donation get(User actor, long id) {
        Donation d = Database.read(c -> donations.findById(c, id)).orElseThrow(() -> ApiException.notFound("Donation not found"));
        assertParticipant(actor, d);
        return d;
    }

    // ----------------------------------------------------------------- create
    /**
     * Body: { ngo_id, item_ids:[1,2] }  or  { ngo_id, items:[{inventory_item_id, quantity}] }
     *       plus optional scheduled_date, pickup_time, route_type, estimated_time, distance_km.
     * Everything runs in ONE transaction.
     */
    public Donation create(User actor, JsonObject body) {
        long ngoId = Optional.ofNullable(Json.dbl(body, "ngo_id")).orElseThrow(() -> ApiException.badRequest("'ngo_id' is required")).longValue();
        List<Long> requested = new ArrayList<>();
        List<Double> requestedQty = new ArrayList<>();
        parseItems(body, requested, requestedQty);
        if (requested.isEmpty()) throw ApiException.badRequest("Select at least one inventory item");

        return Database.tx(c -> {
            User ngo = users.findById(c, ngoId).orElseThrow(() -> ApiException.notFound("NGO not found"));
            if (!ngo.role.equals("ngo") || !ngo.isVerified || !ngo.isActive)
                throw ApiException.badRequest("Selected NGO is not available");

            Donation d = new Donation();
            d.supermarketId = actor.id;
            d.ngoId = ngoId;
            d.status = "pending";
            Set<Long> seen = new HashSet<>();

            for (int i = 0; i < requested.size(); i++) {
                long itemId = requested.get(i);
                if (!seen.add(itemId)) throw ApiException.badRequest("Item " + itemId + " listed twice");
                InventoryItem item = inventory.findById(c, itemId).orElseThrow(() -> ApiException.notFound("Item " + itemId + " not found"));
                if (item.supermarketId != actor.id) throw ApiException.forbidden("Item " + itemId + " is not yours");
                if (inventory.isInActiveDonation(c, itemId)) throw ApiException.conflict("'" + item.itemName + "' is already in an active donation");

                Double q = requestedQty.get(i);
                double qty = (q == null) ? item.quantity : q;
                if (qty <= 0 || qty > item.quantity)
                    throw ApiException.badRequest("Invalid quantity for '" + item.itemName + "' (available " + item.quantity + ")");

                DonationItem line = new DonationItem();
                line.inventoryItemId = itemId;
                line.itemName = item.itemName;
                line.quantity = qty;
                d.items.add(line);
                d.totalKg += qty;
            }

            if (ngo.capacityKg != null && d.totalKg > ngo.capacityKg)
                throw ApiException.badRequest("Donation (" + d.totalKg + " kg) exceeds NGO capacity of " + ngo.capacityKg + " kg");

            // Distance / ETA: use what the client sent, otherwise calculate from GPS coordinates
            User supermarket = users.findById(c, actor.id).orElseThrow();
            d.distanceKm = Json.dbl(body, "distance_km");
            if (d.distanceKm == null && supermarket.latitude != null && ngo.latitude != null) {
                d.distanceKm = GeoUtil.round2(GeoUtil.distanceKm(supermarket.latitude, supermarket.longitude, ngo.latitude, ngo.longitude));
            }
            d.estimatedTime = Json.integer(body, "estimated_time");
            if (d.estimatedTime == null && d.distanceKm != null) d.estimatedTime = (int) Math.ceil(d.distanceKm / AVG_SPEED_KMH * 60);
            d.scheduledDate = Optional.ofNullable(Json.date(body, "scheduled_date")).orElse(LocalDate.now());
            d.pickupTime = Json.str(body, "pickup_time");
            d.routeType = Optional.ofNullable(Json.str(body, "route_type")).orElse("fastest");

            d.id = donations.insert(c, d);
            notifications.insert(c, ngoId,
                    supermarket.orgName + " wants to donate " + d.totalKg + " kg of food (donation #" + d.id + ")", "info");
            return donations.findById(c, d.id).orElseThrow();
        });
    }

    // ----------------------------------------------------------- status change
    public Donation updateStatus(User actor, long donationId, String newStatus) {
        if (newStatus == null || !TRANSITIONS.containsKey(newStatus))
            throw ApiException.badRequest("Unknown status '" + newStatus + "'");

        return Database.tx(c -> {
            Donation d = donations.findById(c, donationId).orElseThrow(() -> ApiException.notFound("Donation not found"));
            assertParticipant(actor, d);

            if (!TRANSITIONS.get(d.status).contains(newStatus))
                throw ApiException.conflict("Cannot change status from '" + d.status + "' to '" + newStatus + "'");
            if (newStatus.equals("confirmed") && actor.role.equals("supermarket"))
                throw ApiException.forbidden("Only the NGO can confirm a donation");

            donations.updateStatus(c, donationId, newStatus);
            syncDelivery(c, d, newStatus);

            if (newStatus.equals("delivered")) completeDelivery(c, d);

            notifyOtherParty(c, actor, d, newStatus);
            return donations.findById(c, donationId).orElseThrow();
        });
    }

    // ---------------------------------------------------------------- helpers
    /** Keep the deliveries table in step with the donation status. */
    private void syncDelivery(Connection c, Donation d, String newStatus) throws SQLException {
        if (newStatus.equals("cancelled")) {
            deliveries.deleteByDonationId(c, d.id);
            return;
        }
        String deliveryStatus = switch (newStatus) {
            case "picked_up" -> "picked_up";
            case "in_transit", "delayed" -> "in_transit";
            case "delivered", "partial_delivery" -> "delivered";
            default -> "scheduled";
        };
        Optional<Delivery> existing = deliveries.findByDonationId(c, d.id);
        if (existing.isPresent()) {
            deliveries.updateStatus(c, existing.get().id, deliveryStatus);
        } else {
            Delivery dl = new Delivery();
            dl.donationId = d.id;
            dl.status = deliveryStatus;
            dl.driverName = "To be assigned";
            dl.vehicleNumber = "-";
            dl.etaMinutes = d.estimatedTime == null ? 0 : d.estimatedTime;
            deliveries.insert(c, dl);
        }
    }

    /** On delivery: remove the donated stock from inventory and credit the NGO's meals counter. */
    private void completeDelivery(Connection c, Donation d) throws SQLException {
        for (DonationItem line : d.items) {
            if (line.inventoryItemId == null) continue;
            Optional<InventoryItem> found = inventory.findById(c, line.inventoryItemId);
            if (found.isEmpty()) continue;
            InventoryItem item = found.get();
            double remaining = item.quantity - line.quantity;
            if (remaining <= 0.0001) inventory.delete(c, item.id);
            else { item.quantity = remaining; inventory.update(c, item); }
        }
        users.addMeals(c, d.ngoId, (int) Math.round(d.totalKg * MEALS_PER_KG));
    }

    private void notifyOtherParty(Connection c, User actor, Donation d, String status) throws SQLException {
        String type = switch (status) {
            case "delivered" -> "success";
            case "cancelled", "delayed", "partial_delivery" -> "warning";
            default -> "info";
        };
        String msg = "Donation #" + d.id + " is now '" + status.replace('_', ' ') + "'";
        if (actor.id != d.supermarketId) notifications.insert(c, d.supermarketId, msg, type);
        if (actor.id != d.ngoId)         notifications.insert(c, d.ngoId, msg, type);
    }

    private void assertParticipant(User actor, Donation d) {
        boolean ok = actor.role.equals("admin") || actor.id == d.supermarketId || actor.id == d.ngoId;
        if (!ok) throw ApiException.forbidden("You are not part of this donation");
    }

    private void parseItems(JsonObject body, List<Long> ids, List<Double> qtys) {
        JsonElement itemsEl = body.get("items");
        JsonElement idsEl = body.get("item_ids");
        try {
            if (itemsEl != null && itemsEl.isJsonArray()) {
                for (JsonElement e : (JsonArray) itemsEl) {
                    JsonObject o = e.getAsJsonObject();
                    ids.add(o.get("inventory_item_id").getAsLong());
                    qtys.add(Json.dbl(o, "quantity"));
                }
            } else if (idsEl != null && idsEl.isJsonArray()) {
                for (JsonElement e : (JsonArray) idsEl) {
                    ids.add(e.getAsLong());
                    qtys.add(null); // null = donate the full quantity
                }
            }
        } catch (RuntimeException ex) {
            throw ApiException.badRequest("Invalid 'items' / 'item_ids' format");
        }
    }
}
