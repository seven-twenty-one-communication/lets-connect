package com.letsconnect.app.service;

import com.letsconnect.app.model.entity.OtpChallenge;
import com.letsconnect.app.repository.OtpChallengeRepository;
import io.micrometer.core.instrument.MeterRegistry;
import io.micrometer.core.instrument.Timer;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;

@Service
public class OtpService {
    private static final Duration REQUEST_WINDOW = Duration.ofHours(1);
    private static final int MAX_REQUESTS_PER_WINDOW = 5;
    private static final int MAX_VERIFICATION_ATTEMPTS = 5;

    private final OtpProvider provider;
    private final OtpChallengeRepository challengeRepository;
    private final MeterRegistry meterRegistry;
    private final Clock clock;
    private final SecureRandom secureRandom = new SecureRandom();
    private final String hashSecret;
    private final Duration timeToLive;
    private final Duration resendCooldown;
    private final Duration lockDuration;

    public OtpService(
            OtpProvider provider,
            OtpChallengeRepository challengeRepository,
            MeterRegistry meterRegistry,
            Clock clock,
            @Value("${otp.hash-secret:}") String hashSecret,
            @Value("${otp.ttl:5m}") Duration timeToLive,
            @Value("${otp.resend-cooldown:60s}") Duration resendCooldown,
            @Value("${otp.lock-duration:15m}") Duration lockDuration
    ) {
        if (hashSecret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("OTP_HASH_SECRET must be at least 32 bytes");
        }
        if (timeToLive.isNegative() || timeToLive.isZero()
                || resendCooldown.isNegative() || resendCooldown.isZero()
                || lockDuration.isNegative() || lockDuration.isZero()) {
            throw new IllegalStateException("OTP durations must be positive");
        }
        this.provider = provider;
        this.challengeRepository = challengeRepository;
        this.meterRegistry = meterRegistry;
        this.clock = clock;
        this.hashSecret = hashSecret;
        this.timeToLive = timeToLive;
        this.resendCooldown = resendCooldown;
        this.lockDuration = lockDuration;
    }

    @Transactional
    public String sendOtp(String phoneNumber) {
        Instant now = clock.instant();
        OtpChallenge challenge = challengeRepository.findByPhoneNumberForUpdate(phoneNumber).orElse(null);
        if (challenge != null && challenge.getLockedUntil() != null && challenge.getLockedUntil().isAfter(now)) {
            throw limited();
        }
        if (challenge != null && challenge.getResendAvailableAt() != null
                && challenge.getResendAvailableAt().isAfter(now)) {
            throw limited();
        }
        if (challenge != null && challenge.getRequestWindowStartedAt() != null
                && challenge.getRequestWindowStartedAt().plus(REQUEST_WINDOW).isAfter(now)
                && challenge.getRequestsInWindow() >= MAX_REQUESTS_PER_WINDOW) {
            throw limited();
        }
        if (provider.isDummy() && !provider.allowsPhoneNumber(phoneNumber)) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "OTP is unavailable for this number");
        }

        String otp = provider.isDummy() && provider.dummyCode() != null
                ? provider.dummyCode()
                : String.format("%06d", secureRandom.nextInt(1_000_000));
        if (challenge == null) {
            challenge = new OtpChallenge();
            challenge.setPhoneNumber(phoneNumber);
            challenge.setRequestWindowStartedAt(now);
            challenge.setRequestsInWindow(0);
        } else if (challenge.getRequestWindowStartedAt() == null
                || !challenge.getRequestWindowStartedAt().plus(REQUEST_WINDOW).isAfter(now)) {
            challenge.setRequestWindowStartedAt(now);
            challenge.setRequestsInWindow(0);
        }
        challenge.setOtpHash(hashOtp(phoneNumber, otp));
        challenge.setExpiresAt(now.plus(timeToLive));
        challenge.setResendAvailableAt(now.plus(resendCooldown));
        challenge.setAttempts(0);
        challenge.setLockedUntil(null);
        challenge.setRequestsInWindow(challenge.getRequestsInWindow() + 1);
        challengeRepository.saveAndFlush(challenge);

        Timer.Sample sample = Timer.start(meterRegistry);
        String result = "success";
        try {
            provider.deliver(phoneNumber, otp);
            meterRegistry.counter("callin.provider.requests", "provider", providerName(), "operation", "otp_send", "result", "success").increment();
        } catch (RuntimeException exception) {
            result = "failure";
            meterRegistry.counter("callin.provider.requests", "provider", providerName(), "operation", "otp_send", "result", "failure").increment();
            throw exception;
        } finally {
            sample.stop(Timer.builder("callin.provider.latency")
                    .tag("provider", providerName())
                    .tag("operation", "otp_send")
                    .tag("result", result)
                    .register(meterRegistry));
        }
        return provider.isDummy() ? otp : null;
    }

    @Transactional
    public boolean verifyOtp(String phoneNumber, String otp) {
        Instant now = clock.instant();
        OtpChallenge challenge = challengeRepository.findByPhoneNumberForUpdate(phoneNumber).orElse(null);
        if (challenge == null || challenge.getExpiresAt() == null || !challenge.getExpiresAt().isAfter(now)
                || (challenge.getLockedUntil() != null && challenge.getLockedUntil().isAfter(now))) {
            return false;
        }

        boolean matches = MessageDigest.isEqual(
                Base64.getDecoder().decode(challenge.getOtpHash()),
                Base64.getDecoder().decode(hashOtp(phoneNumber, otp))
        );
        if (matches) {
            challengeRepository.delete(challenge);
            meterRegistry.counter("callin.provider.requests", "provider", providerName(), "operation", "otp_verify", "result", "success").increment();
            return true;
        }

        int attempts = challenge.getAttempts() + 1;
        challenge.setAttempts(attempts);
        if (attempts >= MAX_VERIFICATION_ATTEMPTS) {
            challenge.setLockedUntil(now.plus(lockDuration));
        }
        challengeRepository.save(challenge);
        meterRegistry.counter("callin.provider.requests", "provider", providerName(), "operation", "otp_verify", "result", "failure").increment();
        return false;
    }

    private String hashOtp(String phoneNumber, String otp) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(hashSecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return Base64.getEncoder().encodeToString(
                    mac.doFinal((phoneNumber + ":" + otp).getBytes(StandardCharsets.UTF_8))
            );
        } catch (java.security.GeneralSecurityException exception) {
            throw new IllegalStateException("Unable to protect OTP verification state", exception);
        }
    }

    private String providerName() {
        return provider.getClass().getSimpleName();
    }

    private ResponseStatusException limited() {
        return new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "OTP request limit reached");
    }
}
