package com.foodbridge.service;

import com.foodbridge.config.Database;
import com.foodbridge.dao.DeliveryDao;
import com.foodbridge.dao.DonationDao;
import com.foodbridge.model.Delivery;
import com.foodbridge.model.Donation;
import com.foodbridge.model.User;
import com.foodbridge.util.ApiException;
import com.foodbridge.util.Json;
import com.google.gson.JsonObject;

import java.util.List;

public class DeliveryService {
    private final DeliveryDao deliveries = new DeliveryDao();
    private final DonationDao donations = new DonationDao();

    public List<Delivery> list(User actor) {
        Long supermarket = actor.role.equals("supermarket") ? Long.valueOf(actor.id) : null;
        Long ngo = actor.role.equals("ngo") ? Long.valueOf(actor.id) : null;
        return Database.read(c -> deliveries.find(c, supermarket, ngo));
    }

    /** Assign driver / vehicle / ETA. Status changes happen through DonationService.updateStatus. */
    public Delivery updateDetails(User actor, long id, JsonObject body) {
        return Database.tx(c -> {
            Delivery d = deliveries.findById(c, id).orElseThrow(() -> ApiException.notFound("Delivery not found"));
            Donation don = donations.findById(c, d.donationId).orElseThrow();
            if (!actor.role.equals("admin") && don.supermarketId != actor.id)
                throw ApiException.forbidden("Only the donating supermarket can assign the driver");

            String driver = Json.requireStr(body, "driver_name");
            String vehicle = Json.requireStr(body, "vehicle_number");
            Integer eta = Json.integer(body, "eta_minutes");
            deliveries.updateDetails(c, id, driver, vehicle, eta == null ? d.etaMinutes : eta);
            return deliveries.findById(c, id).orElseThrow();
        });
    }
}
