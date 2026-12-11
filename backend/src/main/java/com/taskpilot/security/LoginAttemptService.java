package com.taskpilot.security;

import com.taskpilot.exception.TooManyRequestsException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Slows down password guessing. Failed logins are counted in a sliding time window:
 * per (client address + username), and per client address across all usernames.
 * Once a limit is reached, further attempts get 429 until old failures leave the window.
 *
 * In memory, so the counts reset on restart and aren't shared between instances.
 * That's enough for a single server; several instances would need a shared store (e.g. Redis).
 */
@Service
public class LoginAttemptService {

    private static final int MAX_TRACKED_KEYS = 50_000;

    private final int maxPerUser;
    private final int maxPerAddress;
    private final Duration window;
    private final Clock clock;
    private final Map<String, Deque<Instant>> failures = new ConcurrentHashMap<>();

    @Autowired
    public LoginAttemptService(
            @Value("${taskpilot.login.max-failures-per-user:5}") int maxPerUser,
            @Value("${taskpilot.login.max-failures-per-address:30}") int maxPerAddress,
            @Value("${taskpilot.login.window:PT15M}") Duration window) {
        this(maxPerUser, maxPerAddress, window, Clock.systemUTC());
    }

    LoginAttemptService(int maxPerUser, int maxPerAddress, Duration window, Clock clock) {
        this.maxPerUser = maxPerUser;
        this.maxPerAddress = maxPerAddress;
        this.window = window;
        this.clock = clock;
    }

    /** Throws 429 if this address, or this address and username, has failed too often recently. */
    public void checkAllowed(String address, String username) {
        Instant now = clock.instant();
        long waitUser = secondsUntilAllowed(userKey(address, username), maxPerUser, now);
        long waitAddress = secondsUntilAllowed(addressKey(address), maxPerAddress, now);
        long wait = Math.max(waitUser, waitAddress);
        if (wait > 0) {
            throw new TooManyRequestsException(
                    "Too many failed sign-in attempts. Try again in " + Math.max(1, (wait + 59) / 60) + " minute(s).", wait);
        }
    }

    public void recordFailure(String address, String username) {
        Instant now = clock.instant();
        if (failures.size() > MAX_TRACKED_KEYS) {
            purgeExpired(now);
        }
        add(userKey(address, username), now);
        add(addressKey(address), now);
    }

    /** A successful login clears that user's failures from this address. */
    public void recordSuccess(String address, String username) {
        failures.remove(userKey(address, username));
    }

    private long secondsUntilAllowed(String key, int limit, Instant now) {
        Deque<Instant> times = failures.get(key);
        if (times == null) return 0;
        synchronized (times) {
            prune(times, now);
            if (times.size() < limit) return 0;
            // Allowed again once enough of the oldest failures fall out of the window.
            Instant oldestThatMustExpire = times.stream().skip(times.size() - limit).findFirst().orElse(now);
            return Math.max(1, Duration.between(now, oldestThatMustExpire.plus(window)).toSeconds());
        }
    }

    private void add(String key, Instant now) {
        Deque<Instant> times = failures.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (times) {
            prune(times, now);
            times.addLast(now);
        }
    }

    private void prune(Deque<Instant> times, Instant now) {
        Instant cutoff = now.minus(window);
        while (!times.isEmpty() && !times.peekFirst().isAfter(cutoff)) {
            times.pollFirst();
        }
    }

    private void purgeExpired(Instant now) {
        failures.entrySet().removeIf(e -> {
            synchronized (e.getValue()) {
                prune(e.getValue(), now);
                return e.getValue().isEmpty();
            }
        });
    }

    private static String userKey(String address, String username) {
        return "u:" + address + "|" + (username == null ? "" : username.trim().toLowerCase(Locale.ROOT));
    }

    private static String addressKey(String address) {
        return "a:" + address;
    }
}
