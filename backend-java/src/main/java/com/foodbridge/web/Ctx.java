package com.foodbridge.web;

import com.foodbridge.model.User;
import com.foodbridge.util.ApiException;
import com.google.gson.JsonObject;

import java.util.Map;

/** Everything a route handler needs to know about the current request. */
public class Ctx {
    public final Map<String, String> pathParams;
    public final Map<String, String> query;
    public final JsonObject body;
    public final User user;      // null on public routes
    public final String token;
    public int status = 200;     // handlers may change it (e.g. 201 Created)

    public Ctx(Map<String, String> pathParams, Map<String, String> query, JsonObject body, User user, String token) {
        this.pathParams = pathParams;
        this.query = query;
        this.body = body;
        this.user = user;
        this.token = token;
    }

    public long pathLong(String name) {
        try { return Long.parseLong(pathParams.get(name)); }
        catch (NumberFormatException e) { throw ApiException.badRequest("Invalid id in URL"); }
    }

    public Long queryLong(String name) {
        String v = query.get(name);
        if (v == null || v.isBlank()) return null;
        try { return Long.parseLong(v); }
        catch (NumberFormatException e) { throw ApiException.badRequest("'" + name + "' must be a number"); }
    }

    public double queryDouble(String name) {
        String v = query.get(name);
        if (v == null) throw ApiException.badRequest("'" + name + "' is required");
        try { return Double.parseDouble(v); }
        catch (NumberFormatException e) { throw ApiException.badRequest("'" + name + "' must be a number"); }
    }
}
