package com.foodbridge.web;

import com.foodbridge.model.User;
import com.foodbridge.service.AuthService;
import com.foodbridge.util.ApiException;
import com.foodbridge.util.Json;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.Executors;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Tiny HTTP router on top of the JDK's built-in com.sun.net.httpserver.
 * Handles CORS, JSON in/out, bearer-token authentication, role checks and error mapping.
 */
public class Router {

    @FunctionalInterface
    public interface Handler { Object handle(Ctx ctx) throws Exception; }

    private record Route(String method, Pattern pattern, Handler handler, boolean secured, Set<String> roles) {}

    private final List<Route> routes = new ArrayList<>();
    private final AuthService auth;

    public Router(AuthService auth) { this.auth = auth; }

    /** Public route (no login needed). */
    public void pub(String method, String path, Handler h) {
        routes.add(new Route(method, compile(path), h, false, Set.of()));
    }

    /** Needs a valid token; if roles are given the user must have one of them. */
    public void secure(String method, String path, Handler h, String... roles) {
        routes.add(new Route(method, compile(path), h, true, Set.of(roles)));
    }

    public void start(int port) throws IOException {
        HttpServer server = HttpServer.create(new InetSocketAddress(port), 0);
        server.createContext("/", this::dispatch);
        server.setExecutor(Executors.newFixedThreadPool(8));
        server.start();
    }

    private void dispatch(HttpExchange ex) throws IOException {
        addCors(ex);
        try {
            if (ex.getRequestMethod().equals("OPTIONS")) { ex.sendResponseHeaders(204, -1); return; }

            String path = ex.getRequestURI().getPath();
            boolean pathExists = false;
            for (Route r : routes) {
                Matcher m = r.pattern.matcher(path);
                if (!m.matches()) continue;
                pathExists = true;
                if (!r.method.equals(ex.getRequestMethod())) continue;

                Map<String, String> params = new HashMap<>();
                for (String name : groupNames(r.pattern)) params.put(name, m.group(name));

                String token = bearerToken(ex);
                User user = null;
                if (r.secured) {
                    user = auth.authenticate(token);
                    if (user == null) throw ApiException.unauthorized("Please log in");
                    if (!r.roles.isEmpty() && !r.roles.contains(user.role))
                        throw ApiException.forbidden("This action needs role: " + String.join(" or ", r.roles));
                }

                String body = new String(ex.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
                Ctx ctx = new Ctx(params, parseQuery(ex.getRequestURI().getRawQuery()), Json.parseObject(body), user, token);
                Object result = r.handler.handle(ctx);
                send(ex, ctx.status, result == null ? Map.of("success", true) : result);
                return;
            }
            throw pathExists ? new ApiException(405, "Method not allowed") : ApiException.notFound("No such endpoint: " + path);
        } catch (ApiException e) {
            send(ex, e.status, Map.of("error", e.getMessage()));
        } catch (Exception e) {
            e.printStackTrace();
            send(ex, 500, Map.of("error", "Internal server error"));
        }
    }

    // ---------------------------------------------------------------- helpers
    private void send(HttpExchange ex, int status, Object payload) throws IOException {
        byte[] bytes = Json.toJson(payload).getBytes(StandardCharsets.UTF_8);
        ex.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
        ex.sendResponseHeaders(status, bytes.length);
        ex.getResponseBody().write(bytes);
        ex.close();
    }

    private void addCors(HttpExchange ex) {
        ex.getResponseHeaders().set("Access-Control-Allow-Origin", "*");
        ex.getResponseHeaders().set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
        ex.getResponseHeaders().set("Access-Control-Allow-Headers", "Content-Type, Authorization");
    }

    private String bearerToken(HttpExchange ex) {
        String h = ex.getRequestHeaders().getFirst("Authorization");
        return (h != null && h.startsWith("Bearer ")) ? h.substring(7).trim() : null;
    }

    private Map<String, String> parseQuery(String raw) {
        Map<String, String> q = new HashMap<>();
        if (raw == null || raw.isEmpty()) return q;
        for (String pair : raw.split("&")) {
            String[] kv = pair.split("=", 2);
            q.put(URLDecoder.decode(kv[0], StandardCharsets.UTF_8),
                  kv.length > 1 ? URLDecoder.decode(kv[1], StandardCharsets.UTF_8) : "");
        }
        return q;
    }

    /** "/api/items/{id}" -> regex with a named group (?<id>...) */
    private Pattern compile(String path) {
        return Pattern.compile("^" + path.replaceAll("\\{(\\w+)}", "(?<$1>[^/]+)") + "/?$");
    }

    private List<String> groupNames(Pattern p) {
        List<String> names = new ArrayList<>();
        Matcher m = Pattern.compile("\\(\\?<(\\w+)>").matcher(p.pattern());
        while (m.find()) names.add(m.group(1));
        return names;
    }
}
