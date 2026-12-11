package com.letsconnect.app.service;

import com.letsconnect.app.dto.VoiceCredentials;

import java.util.UUID;

public interface VoiceProvider {
    VoiceCredentials issueCredentials(String channelName, UUID participantId);
}
