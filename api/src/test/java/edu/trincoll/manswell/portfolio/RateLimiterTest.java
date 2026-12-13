package edu.trincoll.manswell.portfolio;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.concurrent.atomic.AtomicLong;

import org.junit.jupiter.api.Test;

/** Spec: abuse and cost runaway. A fixed one-minute window per key, in memory. */
class RateLimiterTest {

    private final AtomicLong now = new AtomicLong(1_000_000L);

    @Test
    void allowsUpToTheLimitThenRefusesInTheSameMinute() {
        RateLimiter limiter = new RateLimiter(3, now::get);
        assertTrue(limiter.tryAcquire("1.2.3.4"));
        assertTrue(limiter.tryAcquire("1.2.3.4"));
        assertTrue(limiter.tryAcquire("1.2.3.4"));
        assertFalse(limiter.tryAcquire("1.2.3.4"));
    }

    @Test
    void keysAreCountedSeparately() {
        RateLimiter limiter = new RateLimiter(1, now::get);
        assertTrue(limiter.tryAcquire("a"));
        assertFalse(limiter.tryAcquire("a"));
        assertTrue(limiter.tryAcquire("b"));
    }

    @Test
    void aNewMinuteStartsANewCount() {
        RateLimiter limiter = new RateLimiter(1, now::get);
        assertTrue(limiter.tryAcquire("a"));
        assertFalse(limiter.tryAcquire("a"));
        now.addAndGet(60_000L);
        assertTrue(limiter.tryAcquire("a"));
    }

    @Test
    void secondsUntilResetCountsDownToTheNextMinute() {
        now.set(120_000L + 45_000L);
        RateLimiter limiter = new RateLimiter(1, now::get);
        assertEquals(15, limiter.secondsUntilReset());
    }

    @Test
    void aLimitBelowOneIsRejected() {
        assertThrows(IllegalArgumentException.class, () -> new RateLimiter(0, now::get));
    }
}
