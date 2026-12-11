package com.foodbridge.model;

import java.time.LocalDateTime;

/** Row of the `deliveries` table. */
public class Delivery {
    public long id;
    public long donationId;
    public String status;            // scheduled | picked_up | in_transit | delivered
    public String driverName;
    public String vehicleNumber;
    public int etaMinutes;
    public LocalDateTime updatedAt;
}
