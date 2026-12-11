package com.taskpilot.security;

import com.taskpilot.exception.TooManyRequestsException;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class LoginAttemptServiceTest {

    /** A clock the test can move forward. */
    static class MutableClock extends Clock {
        Instant now = Instant.parse("2026-01-01T10:00:00Z");

        @Override public ZoneOffset getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(java.time.ZoneId zone) { return this; }
        @Override public Instant instant() { return now; }
    }

    final MutableClock clock = new MutableClock();
    final LoginAttemptService service = new LoginAttemptService(3, 10, Duration.ofMinutes(15), clock);

    @Test
    void blocksAfterLimitAndUnblocksWhenWindowPasses() {
        for (int i = 0; i < 3; i++) service.recordFailure("1.1.1.1", "alice");

        assertThatThrownBy(() -> service.checkAllowed("1.1.1.1", "alice"))
                .isInstanceOf(TooManyRequestsException.class);

        clock.now = clock.now.plus(Duration.ofMinutes(15)).plusSeconds(1);
        assertThatCode(() -> service.checkAllowed("1.1.1.1", "alice")).doesNotThrowAnyException();
    }

    @Test
    void usernameIsCaseInsensitiveAndOtherAddressesAreUnaffected() {
        for (int i = 0; i < 3; i++) service.recordFailure("1.1.1.1", "Alice");

        assertThatThrownBy(() -> service.checkAllowed("1.1.1.1", "alice"))
                .isInstanceOf(TooManyRequestsException.class);
        assertThatCode(() -> service.checkAllowed("2.2.2.2", "alice")).doesNotThrowAnyException();
    }

    @Test
    void addressLimitCoversManyUsernames() {
        for (int i = 0; i < 10; i++) service.recordFailure("1.1.1.1", "user" + i);

        assertThatThrownBy(() -> service.checkAllowed("1.1.1.1", "someone-new"))
                .isInstanceOf(TooManyRequestsException.class);
    }

    @Test
    void successClearsThatUsersFailures() {
        service.recordFailure("1.1.1.1", "alice");
        service.recordFailure("1.1.1.1", "alice");
        service.recordSuccess("1.1.1.1", "alice");
        service.recordFailure("1.1.1.1", "alice");

        assertThatCode(() -> service.checkAllowed("1.1.1.1", "alice")).doesNotThrowAnyException();
    }
}
