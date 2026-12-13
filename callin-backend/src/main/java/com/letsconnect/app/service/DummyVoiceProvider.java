package com.letsconnect.app.service;

import com.letsconnect.app.dto.VoiceCredentials;
import lombok.extern.slf4j.Slf4j;

import java.time.Instant;
import java.util.UUID;

@Slf4j
public class DummyVoiceProvider implements VoiceProvider {
    private final String appId;

    public DummyVoiceProvider(String appId) {
        this.appId = appId;
    }

    @Override
    public VoiceCredentials issueCredentials(String channelName, UUID participantId) {
        log.info("DUMMY PROVIDER voice token channel={} participant={}", channelName, participantId);
        return new VoiceCredentials(
                "dummy",
                appId,
                participantId.toString(),
                "DUMMY_VOICE_" + UUID.randomUUID(),
                Instant.now().plusSeconds(300)
        );
    }
}
