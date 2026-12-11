package com.foodbridge.util;

import com.google.gson.*;
import java.lang.reflect.Type;
import java.time.LocalDate;
import java.time.LocalDateTime;

/** One shared Gson: camelCase Java fields become snake_case JSON (org_name, is_verified ...). */
public final class Json {
    private Json() {}

    public static final Gson GSON = new GsonBuilder()
            .setFieldNamingPolicy(FieldNamingPolicy.LOWER_CASE_WITH_UNDERSCORES)
            .registerTypeAdapter(LocalDate.class, (JsonSerializer<LocalDate>) (d, t, c) -> new JsonPrimitive(d.toString()))
            .registerTypeAdapter(LocalDateTime.class, (JsonSerializer<LocalDateTime>) (d, t, c) -> new JsonPrimitive(d.toString()))
            .create();

    public static String toJson(Object o) { return GSON.toJson(o); }

    public static JsonObject parseObject(String body) {
        if (body == null || body.isBlank()) return new JsonObject();
        try {
            JsonElement e = JsonParser.parseString(body);
            if (!e.isJsonObject()) throw ApiException.badRequest("JSON body must be an object");
            return e.getAsJsonObject();
        } catch (JsonSyntaxException ex) {
            throw ApiException.badRequest("Invalid JSON");
        }
    }

    // ---- small helpers to read fields safely from a request body ----
    public static String str(JsonObject o, String key) {
        JsonElement e = o.get(key);
        return (e == null || e.isJsonNull()) ? null : e.getAsString().trim();
    }

    public static String requireStr(JsonObject o, String key) {
        String v = str(o, key);
        if (v == null || v.isEmpty()) throw ApiException.badRequest("'" + key + "' is required");
        return v;
    }

    public static Double dbl(JsonObject o, String key) {
        JsonElement e = o.get(key);
        if (e == null || e.isJsonNull()) return null;
        try { return e.getAsDouble(); }
        catch (RuntimeException ex) { throw ApiException.badRequest("'" + key + "' must be a number"); }
    }

    public static Integer integer(JsonObject o, String key) {
        Double d = dbl(o, key);
        return d == null ? null : d.intValue();
    }

    public static LocalDate date(JsonObject o, String key) {
        String s = str(o, key);
        if (s == null || s.isEmpty()) return null;
        try { return LocalDate.parse(s.length() > 10 ? s.substring(0, 10) : s); }
        catch (RuntimeException ex) { throw ApiException.badRequest("'" + key + "' must be a date (YYYY-MM-DD)"); }
    }
}
