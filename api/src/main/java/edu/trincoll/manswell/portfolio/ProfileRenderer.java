package edu.trincoll.manswell.portfolio;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;

import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

/**
 * Renders the profile for the system prompt: a label index generated from the JSON, then the JSON unchanged
 * (spec behavior 2, Dec 11 update). Each index line starts with its label, so the label sits beside the words a
 * visitor's question has to match. Generated, never hand-written, so it can't drift from the profile.
 */
public final class ProfileRenderer {

    static final String SHIPPED_PROJECT = "[shipped project]";
    static final String WORK = "[work experience]";
    static final String SHIPPED_SKILL = "[shipped skill]";
    static final String LEARNING = "[learning, not shipped]";
    static final String NOT_YET = "[deliberately not yet]";
    static final String NONE = "(none listed)";

    private static final ObjectMapper MAPPER = new ObjectMapper();

    private ProfileRenderer() {
    }

    public static String render(String profileJson) {
        Map<String, Object> profile = parse(profileJson);
        List<String> lines = new ArrayList<>();
        lines.add("LABEL INDEX: every project, job, skill, learning item and not-yet item in this profile, with its label.");
        lines.add("Check here before saying Patrick has no recorded experience with something.");
        lines.addAll(section(profile, "projects", SHIPPED_PROJECT, ProfileRenderer::projectLine));
        lines.addAll(section(profile, "experience", WORK, ProfileRenderer::workLine));
        lines.addAll(section(profile, "skills", SHIPPED_SKILL, ProfileRenderer::skillLine));
        lines.addAll(section(profile, "learning", LEARNING, ProfileRenderer::learningLine));
        lines.addAll(section(profile, "not_yet", NOT_YET, ProfileRenderer::notYetLine));
        lines.add("");
        lines.add("FULL PROFILE (JSON):");
        lines.add(profileJson.strip());
        return String.join("\n", lines);
    }

    @SuppressWarnings("unchecked")
    private static Map<String, Object> parse(String json) {
        if (json == null || json.isBlank()) {
            throw new IllegalStateException("profile JSON is empty");
        }
        try {
            return MAPPER.readValue(json, Map.class);
        } catch (JacksonException e) {
            throw new IllegalStateException("profile is not valid JSON: " + e.getOriginalMessage(), e);
        }
    }

    @SuppressWarnings("unchecked")
    private static List<String> section(Map<String, Object> profile, String key, String label,
                                        Function<Map<String, Object>, String> line) {
        Object value = profile.get(key);
        List<Map<String, Object>> items = value instanceof List<?> list
                ? list.stream().filter(Map.class::isInstance).map(i -> (Map<String, Object>) i).toList()
                : List.of();
        if (items.isEmpty()) {
            return List.of(label + " " + NONE);
        }
        return items.stream().map(i -> label + " " + line.apply(i)).toList();
    }

    private static String text(Map<String, Object> item, String key) {
        Object v = item.get(key);
        if (v instanceof List<?> list) {
            return String.join(", ", list.stream().map(Objects::toString).toList());
        }
        return v == null ? "" : v.toString();
    }

    private static String projectLine(Map<String, Object> p) {
        return text(p, "name") + " (" + text(p, "context") + ") — stack: " + text(p, "stack");
    }

    private static String workLine(Map<String, Object> e) {
        Object did = e.get("what_i_did");
        String lines = did instanceof List<?> list ? String.join(" ", list.stream().map(Objects::toString).toList()) : "";
        return text(e, "role") + " at " + text(e, "org") + " (" + text(e, "dates") + ") — did: " + lines;
    }

    private static String skillLine(Map<String, Object> s) {
        return text(s, "name") + " — evidence: " + text(s, "evidence");
    }

    private static String learningLine(Map<String, Object> l) {
        return text(l, "name") + " — so far: " + text(l, "what_i_have_done_so_far");
    }

    private static String notYetLine(Map<String, Object> n) {
        return text(n, "name") + " — why: " + text(n, "why_not_yet");
    }
}
