package com.letsconnect.app.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.letsconnect.app.service.AgoraAccessToken2Service;
import com.letsconnect.app.service.AgoraVoiceProvider;
import com.letsconnect.app.service.VoiceProvider;
import com.letsconnect.app.service.ZegoVoiceProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class VoiceProviderConfiguration {
    @Bean
    @ConditionalOnProperty(name = "voice.provider", havingValue = "agora", matchIfMissing = true)
    VoiceProvider agoraVoiceProvider(AgoraAccessToken2Service tokenService) {
        return new AgoraVoiceProvider(tokenService);
    }

    @Bean
    @ConditionalOnProperty(name = "voice.provider", havingValue = "zego")
    VoiceProvider zegoVoiceProvider(
            @Value("${zego.app-id:}") String appId,
            @Value("${zego.server-secret:}") String serverSecret,
            @Value("${zego.token-ttl-seconds:3600}") int tokenTtlSeconds,
            ObjectMapper objectMapper
    ) {
        return new ZegoVoiceProvider(appId, serverSecret, tokenTtlSeconds, objectMapper);
    }

    @Bean
    @ConditionalOnProperty(name = "voice.provider", havingValue = "mock")
    @org.springframework.context.annotation.Profile({"local", "dev", "test"})
    VoiceProvider mockVoiceProvider(
            @Value("${zego.app-id:dev-mock-app-id}") String appId
    ) {
        return (channelName, participantId) ->
                new com.letsconnect.app.dto.VoiceCredentials(
                        "mock", appId, participantId.toString(),
                        "MOCK_VOICE_" + java.util.UUID.randomUUID(),
                        java.time.Instant.now().plusSeconds(300)
                );
    }
}
