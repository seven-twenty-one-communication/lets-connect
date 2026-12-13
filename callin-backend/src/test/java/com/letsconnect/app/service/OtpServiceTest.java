package com.letsconnect.app.service;

import com.letsconnect.app.model.entity.OtpChallenge;
import com.letsconnect.app.repository.OtpChallengeRepository;
import io.micrometer.core.instrument.simple.SimpleMeterRegistry;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

class OtpServiceTest {
    private static final String PHONE = "+919876543210";
    private final Map<String, OtpChallenge> challenges = new ConcurrentHashMap<>();
    private final AtomicReference<Instant> now = new AtomicReference<>(Instant.parse("2026-01-01T00:00:00Z"));
    private OtpService service;

    @BeforeEach
    void setUp() {
        challenges.clear();
        OtpChallengeRepository repository = mock(OtpChallengeRepository.class);
        when(repository.findByPhoneNumberForUpdate(anyString()))
                .thenAnswer(invocation -> Optional.ofNullable(challenges.get(invocation.getArgument(0))));
        when(repository.saveAndFlush(any(OtpChallenge.class))).thenAnswer(invocation -> {
            OtpChallenge challenge = invocation.getArgument(0);
            challenges.put(challenge.getPhoneNumber(), challenge);
            return challenge;
        });
        when(repository.save(any(OtpChallenge.class))).thenAnswer(invocation -> {
            OtpChallenge challenge = invocation.getArgument(0);
            challenges.put(challenge.getPhoneNumber(), challenge);
            return challenge;
        });
        doAnswer(invocation -> {
            OtpChallenge challenge = invocation.getArgument(0);
            challenges.remove(challenge.getPhoneNumber());
            return null;
        }).when(repository).delete(any(OtpChallenge.class));

        service = new OtpService(
                new DummyOtpProvider(Set.of(PHONE), "123456"),
                repository,
                new SimpleMeterRegistry(),
                new MutableClock(now),
                "test-secret-with-more-than-thirty-two-bytes-for-hmac",
                Duration.ofMinutes(5),
                Duration.ofSeconds(60),
                Duration.ofMinutes(15)
        );
    }

    @Test
    void otpIsStoredAsHashAndCanOnlyBeUsedOnce() {
        assertFalse(service.verifyOtp(PHONE, "123456"));
        assertEquals("123456", service.sendOtp(PHONE));
        assertNotEquals("123456", challenges.get(PHONE).getOtpHash());
        assertTrue(service.verifyOtp(PHONE, "123456"));
        assertFalse(service.verifyOtp(PHONE, "123456"));
    }

    @Test
    void otpExpiresAfterFiveMinutes() {
        service.sendOtp(PHONE);
        now.set(now.get().plus(Duration.ofMinutes(5)));
        assertFalse(service.verifyOtp(PHONE, "123456"));
    }

    @Test
    void resendCooldownAndHourlyRequestLimitAreEnforced() {
        service.sendOtp(PHONE);
        assertThrows(ResponseStatusException.class, () -> service.sendOtp(PHONE));

        for (int request = 1; request < 5; request++) {
            now.set(now.get().plusSeconds(60));
            service.sendOtp(PHONE);
        }
        now.set(now.get().plusSeconds(60));
        assertThrows(ResponseStatusException.class, () -> service.sendOtp(PHONE));
    }

    @Test
    void fifthIncorrectAttemptLocksVerification() {
        service.sendOtp(PHONE);
        for (int attempt = 0; attempt < 5; attempt++) {
            assertFalse(service.verifyOtp(PHONE, "000000"));
        }
        assertFalse(service.verifyOtp(PHONE, "123456"));
    }

    @Test
    void dummyProviderRejectsUnconfiguredNumbers() {
        assertThrows(ResponseStatusException.class, () -> service.sendOtp("+919000000000"));
        assertTrue(challenges.isEmpty());
    }

    private static final class MutableClock extends Clock {
        private final AtomicReference<Instant> now;

        private MutableClock(AtomicReference<Instant> now) {
            this.now = now;
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return now.get();
        }
    }
}
