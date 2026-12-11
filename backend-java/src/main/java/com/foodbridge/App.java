package com.foodbridge;

import com.foodbridge.config.DataSeeder;
import com.foodbridge.config.Database;
import com.foodbridge.service.AuthService;
import com.foodbridge.web.Router;
import com.foodbridge.web.Routes;

/** Entry point:  java -jar foodbridge-backend.jar   (PORT env var changes the port, default 8080) */
public class App {
    public static void main(String[] args) throws Exception {
        Database.init();          // connect + create tables
        DataSeeder.seedIfEmpty(); // demo data on first run

        AuthService auth = new AuthService();
        Router router = new Router(auth);
        Routes.register(router, auth);

        int port = Integer.parseInt(System.getenv().getOrDefault("PORT", "8080"));
        router.start(port);
        System.out.println("FoodBridge Java API running at http://localhost:" + port + "/api/health");
    }
}
