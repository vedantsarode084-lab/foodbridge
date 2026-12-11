package com.foodbridge.model;

import java.time.LocalDateTime;

/** Row of the `notifications` table. */
public class Notification {
    public long id;
    public long userId;
    public String message;
    public String type;              // info | warning | success
    public boolean read;
    public LocalDateTime createdAt;
}
