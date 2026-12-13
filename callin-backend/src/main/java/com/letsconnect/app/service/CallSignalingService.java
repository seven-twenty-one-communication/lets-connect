package com.letsconnect.app.service;

import com.letsconnect.app.model.entity.CallSession;
import com.letsconnect.app.dto.VoiceCredentials;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class CallSignalingService {

    private final SimpMessagingTemplate messagingTemplate;

    /**
     * Wakes up the listener's phone via WebSocket (and companion FCM) with full incoming call UI data.
     */
    public void sendIncomingCall(
            UUID listenerUserId,
            CallSession session,
            String callerNickname,
            String callerAvatar,
            String categoryName
    ) {
        String destination = "/topic/listener/" + listenerUserId;
        Map<String, Object> payload = new java.util.HashMap<>();
        payload.put("type", "INCOMING_CALL");
        payload.put("callSessionId", session.getId());
        payload.put("channelName", session.getChannelName());
        payload.put("callerNickname", callerNickname);
        payload.put("callerAvatar", callerAvatar);
        payload.put("categoryName", categoryName != null ? categoryName : "Casual Chit-Chat");
        payload.put("ratePerMinuteCoins", session.getRatePerMinuteCoins());
        payload.put("timestamp", System.currentTimeMillis());

        log.info("Dispatching INCOMING_CALL to listener {}", listenerUserId);
        messagingTemplate.convertAndSend(destination, payload);
    }

    /**
     * Notifies caller that listener accepted the call.
     */
    public void sendCallAccepted(UUID callSessionId, VoiceCredentials credentials, String channelName) {
        String destination = "/topic/call/" + callSessionId;
        Map<String, Object> payload = new java.util.HashMap<>();
        payload.put("type", "CALL_ACCEPTED");
        payload.put("callSessionId", callSessionId);
        payload.put("voiceProvider", credentials.provider());
        payload.put("voiceAppId", credentials.appId());
        payload.put("voiceUserId", credentials.userId());
        payload.put("voiceToken", credentials.token());
        payload.put("voiceTokenExpiresAt", credentials.expiresAt());
        if ("agora".equals(credentials.provider())) {
            payload.put("agoraToken", credentials.token());
        }
        payload.put("channelName", channelName);
        payload.put("timestamp", System.currentTimeMillis());

        log.info("Dispatching CALL_ACCEPTED for call {}", callSessionId);
        messagingTemplate.convertAndSend(destination, payload);
    }

    /**
     * Notifies caller that listener is busy or declined.
     */
    public void sendCallRejected(UUID callSessionId, String reason) {
        String destination = "/topic/call/" + callSessionId;
        Map<String, Object> payload = Map.of(
                "type", "CALL_REJECTED",
                "callSessionId", callSessionId,
                "reason", reason,
                "timestamp", System.currentTimeMillis()
        );

        log.info("Dispatching CALL_REJECTED for call {}: {}", callSessionId, reason);
        messagingTemplate.convertAndSend(destination, payload);
    }

    /**
     * Warns both participants that caller's coins are about to expire (1 minute left).
     */
    public void sendLowBalanceWarning(UUID callSessionId, long remainingCoins, int minutesLeft) {
        String destination = "/topic/call/" + callSessionId;
        Map<String, Object> payload = Map.of(
                "type", "LOW_BALANCE_WARNING",
                "callSessionId", callSessionId,
                "remainingCoins", remainingCoins,
                "minutesLeft", minutesLeft,
                "timestamp", System.currentTimeMillis()
        );

        log.info("Dispatching LOW_BALANCE_WARNING for call {}", callSessionId);
        messagingTemplate.convertAndSend(destination, payload);
    }

    /**
     * Notifies both participants that the call is terminated.
     */
    public void sendCallEnded(UUID callSessionId, String disconnectReason, int durationSeconds) {
        String destination = "/topic/call/" + callSessionId;
        Map<String, Object> payload = Map.of(
                "type", "CALL_ENDED",
                "callSessionId", callSessionId,
                "disconnectReason", disconnectReason,
                "durationSeconds", durationSeconds,
                "timestamp", System.currentTimeMillis()
        );

        log.info("Dispatching CALL_ENDED for call {}: {}", callSessionId, disconnectReason);
        messagingTemplate.convertAndSend(destination, payload);
    }
}
