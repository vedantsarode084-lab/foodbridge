package com.foodbridge.service;

import com.foodbridge.config.Database;
import com.foodbridge.dao.UserDao;
import com.foodbridge.model.User;
import com.foodbridge.util.ApiException;
import com.foodbridge.util.GeoUtil;

import java.util.*;

public class UserService {
    private final UserDao users = new UserDao();

    public List<User> listAll() {
        return Database.read(users::findAll);
    }

    public User setVerified(long id, boolean verified) {
        return Database.tx(c -> {
            if (!users.setVerified(c, id, verified)) throw ApiException.notFound("User not found");
            return users.findById(c, id).orElseThrow();
        });
    }

    public User setActive(long id, boolean active) {
        return Database.tx(c -> {
            if (!users.setActive(c, id, active)) throw ApiException.notFound("User not found");
            return users.findById(c, id).orElseThrow();
        });
    }

    /** Verified NGOs, nearest first, each with a distance_km field. */
    public List<Map<String, Object>> nearbyNgos(double lat, double lon) {
        List<User> ngos = Database.read(c -> users.findByRole(c, "ngo"));
        List<Map<String, Object>> out = new ArrayList<>();
        for (User n : ngos) {
            if (!n.isVerified || n.latitude == null || n.longitude == null) continue;
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", n.id);
            row.put("org_name", n.orgName);
            row.put("address", n.address);
            row.put("capacity_kg", n.capacityKg);
            row.put("distance_km", GeoUtil.round2(GeoUtil.distanceKm(lat, lon, n.latitude, n.longitude)));
            out.add(row);
        }
        out.sort(Comparator.comparingDouble(r -> (Double) r.get("distance_km")));
        return out;
    }
}
