package local.halo.catcursor;

import static org.junit.jupiter.api.Assertions.*;

import java.util.Map;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

class CursorSettingsTest {
    private final JsonMapper json = new JsonMapper();

    @Test
    void defaultsAndExclusions() {
        var config = new CursorSettings(Map.of());
        assertTrue(config.matches("/"));
        assertTrue(config.matches("/archives/hello-halo"));
        assertFalse(config.matches("/console/plugins"));
        assertFalse(config.matches("/login"));
        assertFalse(config.matches("/uc/"));
        var attributes = config.attributes("1.0.0");
        assertEquals("black", attributes.get("data-coat"));
        assertEquals("page", attributes.get("data-random-mode"));
        assertEquals("false", attributes.get("data-mobile"));
        assertEquals("1.0", attributes.get("data-scale"));
        assertEquals("true", attributes.get("data-toggle"));
        assertEquals("true", attributes.get("data-reading"));
    }

    @Test
    void randomPetsChangeOnNavigationUnlessSessionModeIsSelected() {
        var appearance = json.createObjectNode().put("coat", "random-all");
        var config = new CursorSettings(Map.of("appearance", appearance));
        assertEquals("page", config.attributes("1").get("data-random-mode"));
        appearance.put("randomMode", "session");
        assertEquals("session", config.attributes("1").get("data-random-mode"));
        appearance.put("randomMode", "invalid");
        assertEquals("page", config.attributes("1").get("data-random-mode"));
    }

    @Test
    void readingAvoidanceCanBeDisabledIndependentlyOfYarn() {
        var motion = json.createObjectNode().put("reading", false);
        var config = new CursorSettings(Map.of("motion", motion));
        assertEquals("false", config.attributes("1").get("data-reading"));
        assertEquals("true", config.attributes("1").get("data-yarn"));
        motion.put("reading", "invalid");
        assertEquals("true", config.attributes("1").get("data-reading"));
    }

    @Test
    void pathsRequireSegmentBoundaries() {
        var display =
                json.createObjectNode().put("scope", "paths").put("paths", " /about/\r\n/archives/*\n\n//other.site");
        var config = new CursorSettings(Map.of("display", display));
        assertTrue(config.matches("/about"));
        assertTrue(config.matches("/archives"));
        assertTrue(config.matches("/archives/a/b/"));
        assertFalse(config.matches("/archives-old"));
        assertFalse(config.matches("/about/child"));
        assertFalse(config.matches("/"));
        display.put("scope", "home");
        assertTrue(config.matches("/"));
        assertFalse(config.matches("/archives"));
        display.put("scope", "paths").put("paths", "");
        assertFalse(config.matches("/"));
    }

    @Test
    void acceptsEveryPetAndRandomRange() {
        var appearance = json.createObjectNode();
        var config = new CursorSettings(Map.of("appearance", appearance));
        var choices = "black orange white tabby tuxedo calico british american siamese ragdoll maine bengal "
                + "dog pug dachshund hamster rabbit fox random random-other random-all";
        for (String id : choices.split(" ")) {
            appearance.put("coat", id);
            assertEquals(id, config.attributes("1.1.0").get("data-coat"));
        }
    }

    @Test
    void onlyValidatedValuesReachTheScriptTag() {
        var appearance = json.createObjectNode()
                .put("coat", "<script>")
                .put("size", "custom")
                .put("percent", "999");
        var motion = json.createObjectNode().put("yarn", false).put("sleep", -2).put("fps", 999);
        var config = new CursorSettings(Map.of("appearance", appearance, "motion", motion));
        var attr = config.attributes("1");
        assertEquals("black", attr.get("data-coat"));
        assertEquals("1.0", attr.get("data-scale"));
        assertEquals("60", attr.get("data-fps"));
        assertEquals("0", attr.get("data-sleep"));
        assertEquals("false", attr.get("data-yarn"));
        appearance.put("percent", 160).put("coat", "random");
        assertEquals("1.6", config.attributes("1").get("data-scale"));
        assertEquals("random", config.attributes("1").get("data-coat"));
    }
}
