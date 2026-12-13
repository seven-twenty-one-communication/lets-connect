package com.letsconnect.app.service;

import com.letsconnect.app.dto.VoiceCredentials;
import lombok.RequiredArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@RequiredArgsConstructor
public class AgoraVoiceProvider implements VoiceProvider {
    private final AgoraAccessToken2Service agoraTokenService;

    @Override
    public VoiceCredentials issueCredentials(String channelName, UUID participantId) {
        return new VoiceCredentials(
                "agora",
                agoraTokenService.getAppId(),
                "0",
                agoraTokenService.buildToken(channelName, 0),
                Instant.now().plusSeconds(agoraTokenService.getTokenExpirationInSeconds())
        );
    }
}
