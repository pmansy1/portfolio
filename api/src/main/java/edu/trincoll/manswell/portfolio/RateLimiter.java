package edu.trincoll.manswell.portfolio;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.LongSupplier;

/**
 * A fixed one-minute window per key, in memory (spec: abuse and cost runaway).
 * Each update stores a new Window record; old minutes are dropped once the map grows.
 */
public final class RateLimiter {

    private static final long MINUTE_MS = 60_000L;
    private static final int PRUNE_AT = 10_000;

    private record Window(long minute, int count) {
    }

    private final int limit;
    private final LongSupplier clockMillis;
    private final Map<String, Window> windows = new ConcurrentHashMap<>();

    public RateLimiter(int limit, LongSupplier clockMillis) {
        if (limit < 1) {
            throw new IllegalArgumentException("rate limit must be at least 1, was " + limit);
        }
        this.limit = limit;
        this.clockMillis = clockMillis;
    }

    /** Counts one request for the key; false means the key is over its limit this minute. */
    public boolean tryAcquire(String key) {
        long minute = clockMillis.getAsLong() / MINUTE_MS;
        if (windows.size() > PRUNE_AT) {
            windows.entrySet().removeIf(e -> e.getValue().minute() != minute);
        }
        Window w = windows.compute(key, (k, old) ->
                old == null || old.minute() != minute ? new Window(minute, 1) : new Window(minute, old.count() + 1));
        return w.count() <= limit;
    }

    /** Whole seconds until the current window ends, at least 1. */
    public long secondsUntilReset() {
        long intoMinute = clockMillis.getAsLong() % MINUTE_MS;
        return Math.max(1, (MINUTE_MS - intoMinute + 999) / 1000);
    }
}
