package com.letsconnect.app.controller;

import com.letsconnect.app.model.entity.RandomMatchRequest;
import com.letsconnect.app.model.entity.RandomMatchSession;
import com.letsconnect.app.service.AuthenticatedUser;
import com.letsconnect.app.service.PrivacyService;
import com.letsconnect.app.service.RandomMatchService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/matches")
@RequiredArgsConstructor
public class RandomMatchController {
    private final RandomMatchService randomMatchService;
    private final AuthenticatedUser authenticatedUser;
    private final PrivacyService privacyService;

    @PostMapping("/start")
    @Transactional
    public ResponseEntity<?> start(@Valid @RequestBody StartRandomMatchRequest request) {
        UUID userId = authenticatedUser.currentUserId();
        RandomMatchRequest matchRequest = randomMatchService.startMatch(
                userId,
                request.getTopicId(),
                request.getPreferredGender(),
                request.getPreferredAgeGroup()
        );
        return ResponseEntity.ok(matchRequestResponse(matchRequest));
    }

    @GetMapping("/status")
    @Transactional(readOnly = true)
    public ResponseEntity<?> status() {
        UUID userId = authenticatedUser.currentUserId();
        RandomMatchRequest request = randomMatchService.getStatus(userId);
        if (request == null) {
            return ResponseEntity.ok(Map.of("status", "IDLE"));
        }
        return ResponseEntity.ok(matchRequestResponse(request));
    }

    @PostMapping("/{matchId}/accept")
    @Transactional
    public ResponseEntity<?> accept(@PathVariable UUID matchId) {
        UUID userId = authenticatedUser.currentUserId();
        RandomMatchSession session = randomMatchService.accept(userId, matchId);
        return ResponseEntity.ok(matchSessionResponse(session, userId));
    }

    @PostMapping("/{matchId}/reject")
    @Transactional
    public ResponseEntity<?> reject(@PathVariable UUID matchId) {
        UUID userId = authenticatedUser.currentUserId();
        RandomMatchSession session = randomMatchService.reject(userId, matchId);
        return ResponseEntity.ok(matchSessionResponse(session, userId));
    }

    @PostMapping("/cancel")
    @Transactional
    public ResponseEntity<?> cancel() {
        UUID userId = authenticatedUser.currentUserId();
        randomMatchService.cancel(userId);
        return ResponseEntity.ok(Map.of("status", "CANCELLED"));
    }

    @GetMapping("/history")
    @Transactional(readOnly = true)
    public ResponseEntity<List<Map<String, Object>>> history(
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size
    ) {
        UUID userId = authenticatedUser.currentUserId();
        return ResponseEntity.ok(randomMatchService.history(userId, page, size).stream()
                .map(session -> matchSessionResponse(session, userId))
                .toList());
    }

    private Map<String, Object> matchRequestResponse(RandomMatchRequest request) {
        Map<String, Object> response = new java.util.LinkedHashMap<>();
        response.put("requestId", request.getId());
        response.put("status", request.getStatus());
        response.put("matchedSessionId", request.getMatchedSessionId());
        response.put("topicId", request.getTopic() == null ? null : request.getTopic().getId());
        response.put("expiresAt", request.getExpiresAt());
        response.put("createdAt", request.getCreatedAt());
        return response;
    }

    private Map<String, Object> matchSessionResponse(RandomMatchSession session, UUID viewerId) {
        var peer = session.getUserA().getId().equals(viewerId) ? session.getUserB() : session.getUserA();
        boolean canViewPhoto = privacyService.canViewPhoto(peer, viewerId);
        Map<String, Object> response = new java.util.LinkedHashMap<>();
        response.put("matchId", session.getId());
        response.put("status", session.getStatus());
        response.put("peerUserId", peer.getId());
        response.put("peerNickname", peer.getNickname());
        response.put("peerAvatarUrl", canViewPhoto ? peer.getAvatarUrl() : null);
        response.put("photoHidden", !canViewPhoto);
        response.put("topicId", session.getTopic() == null ? null : session.getTopic().getId());
        response.put("acceptedByYou", session.getUserA().getId().equals(viewerId) ? session.isAcceptedA() : session.isAcceptedB());
        response.put("acceptedByPeer", session.getUserA().getId().equals(viewerId) ? session.isAcceptedB() : session.isAcceptedA());
        response.put("expiresAt", session.getExpiresAt());
        response.put("acceptedAt", session.getAcceptedAt());
        response.put("createdAt", session.getCreatedAt());
        return response;
    }

    @Data
    public static class StartRandomMatchRequest {
        private Integer topicId;
        @Size(max = 20)
        private String preferredGender;
        @Size(max = 20)
        private String preferredAgeGroup;
    }
}
