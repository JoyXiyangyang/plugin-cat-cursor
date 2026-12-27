package local.halo.catcursor;

import java.util.Map;
import java.util.Set;
import tools.jackson.databind.JsonNode;

record CursorSettings(Map<String, JsonNode> groups) {
    private static final Set<String> COATS = Set.of(
            "black",
            "orange",
            "white",
            "tabby",
            "tuxedo",
            "calico",
            "british",
            "american",
            "siamese",
            "ragdoll",
            "maine",
            "bengal",
            "dog",
            "pug",
            "dachshund",
            "hamster",
            "rabbit",
            "fox",
            "random",
            "random-other",
            "random-all");
    private static final Set<String> EXCLUDED =
            Set.of("console", "uc", "login", "logout", "signup", "register", "password-reset", "system");

    private String value(String group, String name, String fallback) {
        var settings = groups.get(group);
        if (settings == null) return fallback;
        var item = settings.get(name);
        return item == null || item.isNull() ? fallback : item.asString(fallback);
    }

    private String flag(String group, String key, boolean fallback) {
        return switch (value(group, key, "")) {
            case "true" -> "true";
            case "false" -> "false";
            default -> Boolean.toString(fallback);
        };
    }

    private int number(String group, String key, int fallback, int min, int max) {
        try {
            int n = Integer.parseInt(value(group, key, ""));
            return n >= min && n <= max ? n : fallback;
        } catch (NumberFormatException ignored) {
            return fallback;
        }
    }

    private static String normalize(String path) {
        return path.length() > 1 && path.endsWith("/") ? path.substring(0, path.length() - 1) : path;
    }

    boolean matches(String path) {
        if (path == null
                || !path.startsWith("/")
                || EXCLUDED.contains(path.substring(1).split("/", 2)[0])) return false;
        String request = normalize(path);
        return switch (value("display", "scope", "all")) {
            case "home" -> request.equals("/");
            case "paths" ->
                value("display", "paths", "")
                        .lines()
                        .map(String::strip)
                        .filter(s -> s.startsWith("/") && !s.startsWith("//"))
                        .anyMatch(rule -> {
                            if (!rule.endsWith("/*")) return request.equals(normalize(rule));
                            String parent = rule.substring(0, rule.length() - 2);
                            return request.equals(parent) || request.startsWith(parent + "/");
                        });
            default -> true;
        };
    }

    // Only emit validated choices and bounded numbers, never raw input or path rules.
    Map<String, String> attributes(String version) {
        var coat = value("appearance", "coat", "black");
        var fps = value("motion", "fps", "60");
        var size =
                switch (value("appearance", "size", "medium")) {
                    case "small" -> 70;
                    case "large" -> 130;
                    case "custom" -> number("appearance", "percent", 100, 60, 160);
                    default -> 100;
                };
        return Map.ofEntries(
                Map.entry("src", "/plugins/plugin-cat-cursor/assets/cat-cursor.js?v=" + version),
                Map.entry("defer", "defer"),
                Map.entry("data-coat", COATS.contains(coat) ? coat : "black"),
                Map.entry(
                        "data-random-mode",
                        "session".equals(value("appearance", "randomMode", "page")) ? "session" : "page"),
                Map.entry("data-scale", Double.toString(size / 100.0)),
                Map.entry("data-pointer", "dot".equals(value("appearance", "pointer", "native")) ? "dot" : "native"),
                Map.entry("data-fps", Set.of("30", "60", "120").contains(fps) ? fps : "60"),
                Map.entry("data-sleep", Integer.toString(number("motion", "sleep", 0, 0, 300))),
                Map.entry("data-reading", flag("motion", "reading", true)),
                Map.entry("data-yarn", flag("motion", "yarn", true)),
                Map.entry("data-mobile", flag("display", "mobile", false)),
                Map.entry("data-toggle", flag("display", "toggle", true)));
    }
}
