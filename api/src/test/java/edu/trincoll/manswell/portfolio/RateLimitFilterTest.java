package edu.trincoll.manswell.portfolio;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import edu.trincoll.manswell.portfolio.tools.ClaimCheck;
import edu.trincoll.manswell.portfolio.tools.LoopResult;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** Spec: per-IP limit on /api/chat (here 2 a minute) and a site-wide cap (here 3), with a friendly 429. */
@WebMvcTest(ChatController.class)
@Import({ApiExceptionHandler.class, CorsConfig.class, RateLimitFilter.class})
@TestPropertySource(properties = {"portfolio.allowed-origin=https://patrick.example",
        "portfolio.rate.per-ip-per-minute=2", "portfolio.rate.global-per-minute=3"})
@DirtiesContext(classMode = DirtiesContext.ClassMode.BEFORE_EACH_TEST_METHOD)
class RateLimitFilterTest {

    @Autowired MockMvc mvc;
    @MockitoBean AnswerService answers;
    @MockitoBean ProfileService profile;

    @BeforeEach
    void stub() {
        when(answers.isConfigured()).thenReturn(true);
        when(answers.model()).thenReturn("openai/gpt-4o-mini");
        when(answers.answer(anyString())).thenReturn(new LoopResult("ok", "answer", List.of(), List.of(), 1, 1, 0.0,
                new ClaimCheck(true, List.of())));
        when(profile.rawJson()).thenReturn("{}");
    }

    static MockHttpServletRequestBuilder ask(String forwardedFor) {
        MockHttpServletRequestBuilder b = post("/api/chat").contentType(MediaType.APPLICATION_JSON)
                .content("{\"question\":\"hi\"}");
        return forwardedFor == null ? b : b.header("X-Forwarded-For", forwardedFor);
    }

    @Test
    void theThirdQuestionInAMinuteFromOneVisitorGetsAFriendly429() throws Exception {
        mvc.perform(ask("203.0.113.5")).andExpect(status().isOk());
        mvc.perform(ask("203.0.113.5")).andExpect(status().isOk());
        mvc.perform(ask("203.0.113.5"))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists("Retry-After"))
                .andExpect(jsonPath("$.ok").value(false))
                .andExpect(jsonPath("$.error").value(RateLimitFilter.TOO_MANY));
    }

    @Test
    void theVisitorIsTheFirstForwardedForAddress() throws Exception {
        mvc.perform(ask("203.0.113.5, 76.76.21.1")).andExpect(status().isOk());
        mvc.perform(ask("203.0.113.5, 76.76.21.9")).andExpect(status().isOk());
        mvc.perform(ask("203.0.113.5, 76.76.21.1")).andExpect(status().isTooManyRequests());
        mvc.perform(ask("198.51.100.7, 76.76.21.1")).andExpect(status().isOk());
    }

    @Test
    void theSiteWideCapHoldsEvenAcrossDifferentAddresses() throws Exception {
        mvc.perform(ask("198.51.100.1")).andExpect(status().isOk());
        mvc.perform(ask("198.51.100.2")).andExpect(status().isOk());
        mvc.perform(ask("198.51.100.3")).andExpect(status().isOk());
        mvc.perform(ask("198.51.100.4")).andExpect(status().isTooManyRequests());
    }

    @Test
    void withoutForwardedForTheSocketAddressIsUsed() throws Exception {
        mvc.perform(ask(null)).andExpect(status().isOk());
        mvc.perform(ask(null)).andExpect(status().isOk());
        mvc.perform(ask(null)).andExpect(status().isTooManyRequests());
    }

    @Test
    void theProfileIsNotLimited() throws Exception {
        for (int i = 0; i < 5; i++) {
            mvc.perform(get("/api/profile").header("X-Forwarded-For", "203.0.113.5")).andExpect(status().isOk());
        }
    }
}
