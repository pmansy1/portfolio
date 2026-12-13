package edu.trincoll.manswell.portfolio;

import java.io.IOException;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Limits POST /api/chat: per visitor (first X-Forwarded-For address, set by Vercel and Render) and site-wide.
 * The site-wide cap bounds cost even if someone calls the Render URL directly with forged addresses;
 * the key's $5 spending limit at OpenRouter is the last backstop.
 */
@Component
public class RateLimitFilter extends OncePerRequestFilter {

    static final String TOO_MANY = "Too many questions in a minute. Please wait a moment and try again.";
    private static final String GLOBAL_KEY = "*";
    private static final Logger log = LoggerFactory.getLogger(RateLimitFilter.class);

    private final RateLimiter perVisitor;
    private final RateLimiter siteWide;

    public RateLimitFilter(@Value("${portfolio.rate.per-ip-per-minute}") int perIp,
                           @Value("${portfolio.rate.global-per-minute}") int global) {
        this.perVisitor = new RateLimiter(perIp, System::currentTimeMillis);
        this.siteWide = new RateLimiter(global, System::currentTimeMillis);
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !("POST".equals(request.getMethod()) && "/api/chat".equals(request.getRequestURI()));
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String visitor = visitor(request);
        if (!perVisitor.tryAcquire(visitor)) {
            refuse(response, perVisitor, "per-visitor");
            return;
        }
        if (!siteWide.tryAcquire(GLOBAL_KEY)) {
            refuse(response, siteWide, "site-wide");
            return;
        }
        chain.doFilter(request, response);
    }

    static String visitor(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null) {
            String first = forwarded.split(",", 2)[0].strip();
            if (!first.isEmpty()) {
                return first;
            }
        }
        return request.getRemoteAddr();
    }

    private static void refuse(HttpServletResponse response, RateLimiter limiter, String which) throws IOException {
        log.warn("Chat request refused: {} rate limit reached.", which);
        response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
        response.setHeader("Retry-After", Long.toString(limiter.secondsUntilReset()));
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");
        response.getWriter().write("{\"ok\":false,\"error\":\"" + TOO_MANY + "\"}");
    }
}
