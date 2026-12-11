package com.letsconnect.app.controller;

import com.letsconnect.app.dto.CallInitiateRequest;
import com.letsconnect.app.dto.CallTokenResponse;
import com.letsconnect.app.model.entity.CallReview;
import com.letsconnect.app.model.entity.CallSession;
import com.letsconnect.app.model.entity.Category;
import com.letsconnect.app.model.entity.ListenerProfile;
import com.letsconnect.app.model.entity.User;
import com.letsconnect.app.model.enums.CallStatus;
import com.letsconnect.app.model.enums.DisconnectReason;
import com.letsconnect.app.repository.CallReviewRepository;
import com.letsconnect.app.repository.CallSessionRepository;
import com.letsconnect.app.repository.CategoryRepository;
import com.letsconnect.app.repository.ListenerProfileRepository;
import com.letsconnect.app.repository.UserBlockRepository;
import com.letsconnect.app.repository.UserRepository;
import com.letsconnect.app.service.AuthenticatedUser;
import com.letsconnect.app.service.CallSignalingService;
import com.letsconnect.app.service.CallBillingProcessor;
import com.letsconnect.app.service.PrivacyService;
import com.letsconnect.app.service.VoiceProvider;
import com.letsconnect.app.dto.VoiceCredentials;
import com.letsconnect.app.service.WalletService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.ZonedDateTime;
import java.util.Map;
import java.util.UUID;

@Slf4j
@RestController
@RequestMapping({"/api/calls", "/api/v1/calls"})
@RequiredArgsConstructor
public class CallController {

    private final UserRepository userRepository;
    private final ListenerProfileRepository listenerProfileRepository;
    private final UserBlockRepository userBlockRepository;
    private final CategoryRepository categoryRepository;
    private final CallSessionRepository callSessionRepository;
    private final CallReviewRepository callReviewRepository;
    private final VoiceProvider voiceProvider;
    private final CallSignalingService signalingService;
    private final CallBillingProcessor billingProcessor;
    private final WalletService walletService;
    private final AuthenticatedUser authenticatedUser;
    private final PrivacyService privacyService;

    @GetMapping("/{callId}")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getCallStatus(@PathVariable UUID callId) {
        CallSession session = callSessionRepository.findById(callId).orElse(null);
        if (session == null) {
            return ResponseEntity.notFound().build();
        }
        authenticatedUser.requireParticipant(session.getCaller().getId(), session.getListener().getId());
        return ResponseEntity.ok(Map.of(
                "callSessionId", session.getId(),
                "status", session.getStatus()
        ));
    }

    @PostMapping("/{callId}/confirm-audio")
    @Transactional
    public ResponseEntity<?> confirmCallAudio(@PathVariable UUID callId) {
        CallSession session = callSessionRepository.findByIdForUpdate(callId).orElse(null);
        if (session == null) {
            return ResponseEntity.notFound().build();
        }
        authenticatedUser.require(session.getCaller().getId());
        if (session.getStatus() == CallStatus.CONNECTED) {
            return ResponseEntity.ok(Map.of("callSessionId", session.getId(), "status", session.getStatus()));
        }
        if (session.getStatus() != CallStatus.ACCEPTED) {
            return ResponseEntity.badRequest().body("Only an accepted call can confirm audio");
        }

        session.setStatus(CallStatus.CONNECTED);
        session.setConnectedAt(ZonedDateTime.now());
        callSessionRepository.save(session);
        if (!billingProcessor.startCall(session.getId())) {
            session.setStatus(CallStatus.COMPLETED);
            session.setEndedAt(ZonedDateTime.now());
            session.setDisconnectReason(DisconnectReason.BALANCE_EXHAUSTED);
            listenerProfileRepository.findByUserId(session.getListener().getId()).ifPresent(profile -> {
                profile.setIsOnCall(false);
                listenerProfileRepository.save(profile);
            });
            callSessionRepository.save(session);
            signalingService.sendCallEnded(session.getId(), "BALANCE_EXHAUSTED", 0);
            return ResponseEntity.badRequest().body("Insufficient coin balance to start the call");
        }

        return ResponseEntity.ok(Map.of("callSessionId", session.getId(), "status", session.getStatus()));
    }

    @PostMapping({"", "/initiate"})
    @Transactional
    public ResponseEntity<?> initiateCall(@Valid @RequestBody CallInitiateRequest request) {
        authenticatedUser.require(request.getCallerId());
        User caller = userRepository.findById(request.getCallerId())
                .orElseThrow(() -> new IllegalArgumentException("Caller not found"));

        ListenerProfile listenerProfile = listenerProfileRepository.findByUserIdForUpdate(request.getListenerId())
                .orElseThrow(() -> new IllegalArgumentException("Listener profile not found"));

        if (userBlockRepository.existsBlockBetween(caller.getId(), listenerProfile.getUser().getId())) {
            return ResponseEntity.status(403).body("This call is not allowed");
        }
        if (listenerProfile.getKycStatus() != com.letsconnect.app.model.enums.KycStatus.VERIFIED) {
            return ResponseEntity.badRequest().body("Listener is not verified");
        }
        if (!listenerProfile.getIsOnline()) {
            return ResponseEntity.badRequest().body("Listener is currently offline");
        }
        if (listenerProfile.getIsOnCall()) {
            return ResponseEntity.status(409).body("Listener is currently busy on another call");
        }

        // Enforce minimum balance
        int ratePerMin = listenerProfile.getPricePerMinuteCoins();
        if (ratePerMin <= 0) {
            return ResponseEntity.badRequest().body("Listener call rate is invalid");
        }
        Long callerBalance = walletService.getBalance(caller.getId());
        if (callerBalance < ratePerMin) {
            return ResponseEntity.badRequest().body("Insufficient coin balance. Minimum " + ratePerMin + " coins needed.");
        }

        Category category = null;
        if (request.getCategoryId() != null) {
            category = categoryRepository.findById(request.getCategoryId()).orElse(null);
        }

        String channelName = "call_" + UUID.randomUUID().toString().replace("-", "").substring(0, 16);

        CallSession session = CallSession.builder()
                .channelName(channelName)
                .caller(caller)
                .listener(listenerProfile.getUser())
                .category(category)
                .ratePerMinuteCoins(ratePerMin)
                .status(CallStatus.RINGING)
                .ringingAt(ZonedDateTime.now())
                .build();

        callSessionRepository.save(session);

        // Mark listener as busy
        listenerProfile.setIsOnCall(true);
        listenerProfileRepository.save(listenerProfile);

        // Provider tokens are issued only after the backend has authorized the call.
        VoiceCredentials credentials = voiceProvider.issueCredentials(channelName, caller.getId());

        // Dispatch real-time WebSocket incoming call event to listener
        signalingService.sendIncomingCall(
                listenerProfile.getUser().getId(),
                session,
                caller.getNickname(),
                privacyService.canViewPhoto(caller, listenerProfile.getUser().getId()) ? caller.getAvatarUrl() : null,
                category != null ? category.getName() : "Casual Chit-Chat"
        );

        CallTokenResponse response = CallTokenResponse.builder()
                .callSessionId(session.getId())
                .channelName(channelName)
                .voiceProvider(credentials.provider())
                .voiceAppId(credentials.appId())
                .voiceUserId(credentials.userId())
                .voiceToken(credentials.token())
                .voiceTokenExpiresAt(credentials.expiresAt())
                .agoraAppId("agora".equals(credentials.provider()) ? credentials.appId() : null)
                .agoraToken("agora".equals(credentials.provider()) ? credentials.token() : null)
                .ratePerMinuteCoins(ratePerMin)
                .callerBalance(callerBalance)
                .build();

        return ResponseEntity.ok(response);
    }

    @PostMapping("/{callId}/accept")
    @Transactional
    public ResponseEntity<?> acceptCall(@PathVariable UUID callId) {
        CallSession session = callSessionRepository.findByIdForUpdate(callId)
                .orElseThrow(() -> new IllegalArgumentException("Call session not found"));
        if (session.getStatus() != CallStatus.RINGING) {
            return ResponseEntity.badRequest().body("Call is no longer waiting for acceptance");
        }
        authenticatedUser.require(session.getListener().getId());

        session.setStatus(CallStatus.ACCEPTED);
        callSessionRepository.save(session);

        // Re-check the authenticated listener and call state before issuing credentials.
        VoiceCredentials credentials = voiceProvider.issueCredentials(session.getChannelName(), session.getListener().getId());

        // Signal caller that call is answered
        signalingService.sendCallAccepted(session.getId(), credentials, session.getChannelName());

        return ResponseEntity.ok(CallTokenResponse.builder()
                .callSessionId(session.getId())
                .channelName(session.getChannelName())
                .voiceProvider(credentials.provider())
                .voiceAppId(credentials.appId())
                .voiceUserId(credentials.userId())
                .voiceToken(credentials.token())
                .voiceTokenExpiresAt(credentials.expiresAt())
                .agoraAppId("agora".equals(credentials.provider()) ? credentials.appId() : null)
                .agoraToken("agora".equals(credentials.provider()) ? credentials.token() : null)
                .ratePerMinuteCoins(session.getRatePerMinuteCoins())
                .build());
    }

    @PostMapping("/{callId}/reject")
    @Transactional
    public ResponseEntity<?> rejectCall(
            @PathVariable UUID callId,
            @RequestParam(defaultValue = "Listener is currently unavailable") String reason
    ) {
        CallSession session = callSessionRepository.findByIdForUpdate(callId)
                .orElseThrow(() -> new IllegalArgumentException("Call session not found"));
        if (session.getStatus() != CallStatus.RINGING) {
            return ResponseEntity.badRequest().body("Only a ringing call can be rejected");
        }
        authenticatedUser.require(session.getListener().getId());

        session.setStatus(CallStatus.REJECTED);
        session.setEndedAt(ZonedDateTime.now());
        session.setDisconnectReason(DisconnectReason.LISTENER_HANGUP);
        callSessionRepository.save(session);

        // Free the listener
        listenerProfileRepository.findByUserId(session.getListener().getId()).ifPresent(profile -> {
            profile.setIsOnCall(false);
            listenerProfileRepository.save(profile);
        });

        signalingService.sendCallRejected(session.getId(), reason);
        return ResponseEntity.ok("Call rejected");
    }

    @PostMapping("/{callId}/end")
    @Transactional
    public ResponseEntity<?> endCall(
            @PathVariable UUID callId,
            @RequestParam(defaultValue = "CALLER_HANGUP") DisconnectReason reason
    ) {
        CallSession session = callSessionRepository.findByIdForUpdate(callId)
                .orElseThrow(() -> new IllegalArgumentException("Call session not found"));
        if (session.getStatus() != CallStatus.RINGING
                && session.getStatus() != CallStatus.ACCEPTED
                && session.getStatus() != CallStatus.CONNECTED) {
            return ResponseEntity.ok(Map.of(
                    "callSessionId", session.getId(),
                    "status", session.getStatus(),
                    "durationSeconds", session.getDurationSeconds() == null ? 0 : session.getDurationSeconds()
            ));
        }
        authenticatedUser.requireParticipant(session.getCaller().getId(), session.getListener().getId());

        session.setStatus(CallStatus.COMPLETED);
        session.setEndedAt(ZonedDateTime.now());
        if (session.getConnectedAt() != null) {
            session.setDurationSeconds(Math.toIntExact(Math.max(
                    0,
                    java.time.Duration.between(session.getConnectedAt(), session.getEndedAt()).getSeconds()
            )));
        }
        session.setDisconnectReason(reason);
        callSessionRepository.save(session);

        // Free the listener
        listenerProfileRepository.findByUserId(session.getListener().getId()).ifPresent(profile -> {
            profile.setIsOnCall(false);
            listenerProfileRepository.save(profile);
        });

        signalingService.sendCallEnded(session.getId(), reason.name(), session.getDurationSeconds());
        return ResponseEntity.ok("Call ended successfully");
    }

    @GetMapping("/history")
    @Transactional(readOnly = true)
    public ResponseEntity<java.util.List<Map<String, Object>>> getCallHistory() {
        UUID userId = authenticatedUser.currentUserId();
        var page = org.springframework.data.domain.PageRequest.of(0, 50);
        java.util.List<Map<String, Object>> history = callSessionRepository
                .findByCallerIdOrListenerIdOrderByInitiatedAtDesc(userId, userId, page)
                .stream()
                .map(session -> {
                    boolean isCaller = session.getCaller().getId().equals(userId);
                    User peer = isCaller ? session.getListener() : session.getCaller();
                    boolean reviewed = callReviewRepository.existsByCallSessionId(session.getId());
                    Map<String, Object> row = new java.util.LinkedHashMap<>();
                    row.put("callSessionId", session.getId());
                    row.put("role", isCaller ? "CALLER" : "LISTENER");
                    row.put("peerUserId", peer.getId());
                    row.put("peerNickname", peer.getNickname());
                    boolean canViewPhoto = privacyService.canViewPhoto(peer, userId);
                    row.put("peerAvatarUrl", canViewPhoto ? peer.getAvatarUrl() : null);
                    row.put("photoHidden", !canViewPhoto);
                    row.put("status", session.getStatus());
                    row.put("ratePerMinuteCoins", session.getRatePerMinuteCoins());
                    row.put("durationSeconds", session.getDurationSeconds() == null ? 0 : session.getDurationSeconds());
                    row.put("totalCoinsCharged", session.getTotalCoinsCharged() == null ? 0L : session.getTotalCoinsCharged());
                    row.put("listenerCoinsEarned", session.getListenerCoinsEarned() == null ? 0L : session.getListenerCoinsEarned());
                    row.put("initiatedAt", session.getInitiatedAt());
                    row.put("reviewed", reviewed);
                    return row;
                })
                .toList();
        return ResponseEntity.ok(history);
    }

    @PostMapping("/{callId}/review")
    @Transactional
    public ResponseEntity<?> submitReview(
            @PathVariable UUID callId,
            @Valid @RequestBody CallReviewRequest request
    ) {
        CallSession session = callSessionRepository.findById(callId).orElse(null);
        if (session == null) {
            return ResponseEntity.notFound().build();
        }
        authenticatedUser.require(session.getCaller().getId());
        if (session.getStatus() != CallStatus.COMPLETED) {
            return ResponseEntity.badRequest().body(Map.of("message", "Only completed calls can be reviewed"));
        }
        if (callReviewRepository.existsByCallSessionId(callId)) {
            return ResponseEntity.ok(Map.of("message", "Review already submitted"));
        }

        CallReview review = callReviewRepository.save(CallReview.builder()
                .callSession(session)
                .caller(session.getCaller())
                .listener(session.getListener())
                .rating(request.getRating())
                .feedbackTags(request.getFeedbackTags())
                .reviewText(request.getReviewText())
                .build());

        listenerProfileRepository.findByUserId(session.getListener().getId()).ifPresent(profile -> {
            int existingCount = profile.getTotalReviews() == null ? 0 : profile.getTotalReviews();
            java.math.BigDecimal existingAvg = profile.getRatingAvg() == null
                    ? new java.math.BigDecimal("5.00")
                    : profile.getRatingAvg();
            java.math.BigDecimal newAvg = existingCount == 0
                    ? java.math.BigDecimal.valueOf(request.getRating()).setScale(2, java.math.RoundingMode.HALF_UP)
                    : existingAvg.multiply(java.math.BigDecimal.valueOf(existingCount))
                            .add(java.math.BigDecimal.valueOf(request.getRating()))
                            .divide(java.math.BigDecimal.valueOf(existingCount + 1), 2, java.math.RoundingMode.HALF_UP);
            profile.setTotalReviews(existingCount + 1);
            profile.setRatingAvg(newAvg);
            listenerProfileRepository.save(profile);
        });

        return ResponseEntity.ok(Map.of(
                "reviewId", review.getId(),
                "rating", review.getRating()
        ));
    }

    @lombok.Data
    public static class CallReviewRequest {
        @jakarta.validation.constraints.NotNull
        @jakarta.validation.constraints.Min(1)
        @jakarta.validation.constraints.Max(5)
        private Integer rating;
        private String feedbackTags;
        @jakarta.validation.constraints.Size(max = 500)
        private String reviewText;
    }
}
