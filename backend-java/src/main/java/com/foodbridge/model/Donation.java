package com.foodbridge.model;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/** Row of the `donations` table plus its items. */
public class Donation {
    public long id;
    public long supermarketId;
    public long ngoId;
    public List<DonationItem> items = new ArrayList<>();
    public String itemDetails;       // "Bread (15.0), Milk (20.0)" for display
    public double totalKg;
    public String status;
    public LocalDate scheduledDate;
    public String pickupTime;
    public String routeType;         // fastest | shortest | avoid_traffic
    public Integer estimatedTime;    // minutes
    public Double distanceKm;
    public LocalDateTime createdAt;
}
