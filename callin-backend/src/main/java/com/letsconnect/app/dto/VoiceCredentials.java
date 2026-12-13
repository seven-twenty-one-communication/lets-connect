package com.letsconnect.app.dto;

import java.time.Instant;

public record VoiceCredentials(
        String provider,
        String appId,
        String userId,
        String token,
        Instant expiresAt
) {
}
