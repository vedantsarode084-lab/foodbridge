package com.foodbridge.model;

/** Row of the `users` table. Matches the `User` interface in frontend/src/types.ts. */
public class User {
    public long id;
    public String email;
    /** transient = never sent to the frontend as JSON. */
    public transient String passwordHash;
    public String role;          // supermarket | ngo | admin
    public String orgName;
    public String address;
    public String contact;
    public boolean isVerified;
    public boolean isActive = true;
    public Double latitude;
    public Double longitude;
    public Integer capacityKg;
    public Integer mealsServed;
}
