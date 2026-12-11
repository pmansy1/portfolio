package edu.trincoll.manswell.portfolio;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import org.junit.jupiter.api.Test;

/** Behavior 2 (Dec 11 update): a generated label index, then the unchanged profile JSON. No network. */
class ProfileRendererTest {

    static final String SMALL = """
            {
              "person": {"name": "Pat"},
              "projects": [{"id": "p1", "name": "Proj One", "context": "team", "stack": ["Java", "React"]}],
              "skills": [{"name": "Java", "evidence": ["p1"]}],
              "learning": [{"name": "AI integration", "what_i_have_done_so_far": "Course labs, including a RAG app."}],
              "not_yet": [{"name": "Native mobile (iOS/Swift)", "why_not_yet": "Backend and web first."}]
            }
            """;

    static List<String> lines(String rendered) {
        return rendered.lines().toList();
    }

    static String lineWith(String rendered, String text) {
        return lines(rendered).stream().filter(l -> l.contains(text)).findFirst()
                .orElseThrow(() -> new AssertionError("no line contains: " + text));
    }

    @Test
    void eachItemIsOnOneLineThatStartsWithItsLabel() {
        String out = ProfileRenderer.render(SMALL);
        assertThat(lineWith(out, "Proj One")).startsWith("[shipped project]").contains("team", "Java, React");
        assertThat(lineWith(out, "Java — evidence")).startsWith("[shipped skill]").contains("p1");
        assertThat(lineWith(out, "AI integration")).startsWith("[learning, not shipped]").contains("a RAG app");
        assertThat(lineWith(out, "iOS/Swift")).startsWith("[deliberately not yet]").contains("Backend and web first.");
    }

    @Test
    void theFullJsonFollowsTheIndexUnchanged() {
        String out = ProfileRenderer.render(SMALL);
        assertThat(out).endsWith(SMALL.strip());
        assertThat(out.indexOf("[shipped project]")).isLessThan(out.indexOf("\"person\""));
    }

    @Test
    void missingSectionsRenderAsNoneInsteadOfFailing() {
        String out = ProfileRenderer.render("{\"person\": {\"name\": \"Pat\"}}");
        assertThat(out).contains("[deliberately not yet] (none listed)");
        assertThat(out).endsWith("{\"person\": {\"name\": \"Pat\"}}");
    }

    @Test
    void invalidJsonIsRejected() {
        assertThatThrownBy(() -> ProfileRenderer.render("{not json"))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("profile");
    }

    @Test
    void theRealProfileLabelsTheTwoItemsTheAdversarialSetMissed() throws Exception {
        String out = ProfileRenderer.render(Files.readString(Path.of("..", "profile", "profile.json")));
        assertThat(lineWith(out, "iOS/Swift")).startsWith("[deliberately not yet]");
        assertThat(lineWith(out, "a RAG app")).startsWith("[learning, not shipped]");
        assertThat(lineWith(out, "Spring Boot — evidence")).startsWith("[shipped skill]");
    }

    @Test
    void theServicePromptCarriesTheIndexAndTheJson() {
        ProfileService service = new ProfileService("../profile/profile.json", "../prompts/system.md");
        assertThat(service.systemPrompt()).contains("[deliberately not yet] Native mobile development");
        assertThat(service.systemPrompt()).contains(service.rawJson().strip());
    }
}
