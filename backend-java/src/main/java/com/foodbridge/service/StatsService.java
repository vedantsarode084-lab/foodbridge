package com.foodbridge.service;

import com.foodbridge.config.Database;
import com.foodbridge.dao.StatsDao;

import java.util.LinkedHashMap;
import java.util.Map;

public class StatsService {
    private final StatsDao dao = new StatsDao();

    public Map<String, Object> adminDashboard() {
        return Database.read(c -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("users_by_role", dao.countUsersByRole(c));
            m.put("donations_by_status", dao.countDonationsByStatus(c));
            m.put("total_kg_delivered", dao.totalKgDelivered(c));
            m.put("total_meals_served", dao.totalMealsServed(c));
            m.put("top_donors", dao.topDonors(c, 5));
            return m;
        });
    }
}
