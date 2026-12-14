package com.letsconnect.app.controller;

import com.letsconnect.app.model.entity.CallSession;
import com.letsconnect.app.model.entity.User;
import com.letsconnect.app.model.entity.UserBlock;
import com.letsconnect.app.model.entity.UserReport;
import com.letsconnect.app.model.enums.CallStatus;
import com.letsconnect.app.model.enums.DisconnectReason;
import com.letsconnect.app.repository.CallSessionRepository;
import com.letsconnect.app.repository.ListenerProfileRepository;
import com.letsconnect.app.repository.UserBlockRepository;
import com.letsconnect.app.repository.UserReportRepository;
import com.letsconnect.app.repository.UserRepository;
import com.letsconnect.app.service.AuthenticatedUser;
import com.letsconnect.app.service.CallSignalingService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.ZonedDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping({"/api/safety", "/api/v1/safety"})
@RequiredArgsConstructor
public class SafetyController {
    private final UserRepository userRepository;
    private final UserBlockRepository userBlockRepository;
    private final UserReportRepository userReportRepository;
    private final CallSessionRepository callSessionRepository;
    private final ListenerProfileRepository listenerProfileRepository;
    private final CallSignalingService signalingService;
    private final AuthenticatedUser authenticatedUser;

    @PostMapping("/{userId}/blocks")
    @Transactional
    public ResponseEntity<?> blockUser(
            @PathVariable UUID userId,
            @Valid @RequestBody BlockUserRequest request
    ) {
        authenticatedUser.require(userId);
        if (userId.equals(request.getBlockedUserId())) {
            return ResponseEntity.badRequest().body(Map.of("message", "You cannot block yourself"));
        }
        User blocker = userRepository.findById(userId).orElse(null);
        User blocked = userRepository.findById(request.getBlockedUserId()).orElse(null);
        if (blocker == null || blocked == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "User not found"));
        }
        if (userBlockRepository.findByBlockerIdAndBlockedId(userId, blocked.getId()).isEmpty()) {
            userBlockRepository.save(UserBlock.builder().blocker(blocker).blocked(blocked).build());
        }

        // Terminate any active call between blocker and blocked user immediately
        List<CallSession> activeCalls = callSessionRepository.findActiveCallsBetween(
                blocker.getId(),
                blocked.getId(),
                List.of(CallStatus.RINGING, CallStatus.CONNECTED)
        );
        for (CallSession activeCall : activeCalls) {
            callSessionRepository.findByIdForUpdate(activeCall.getId()).ifPresent(locked -> {
                if (locked.getStatus() != CallStatus.RINGING && locked.getStatus() != CallStatus.CONNECTED) {
                    return;
                }
                boolean wasConnected = locked.getStatus() == CallStatus.CONNECTED;
                ZonedDateTime now = ZonedDateTime.now();
                locked.setStatus(wasConnected ? CallStatus.COMPLETED : CallStatus.MISSED);
                locked.setEndedAt(now);
                if (wasConnected && locked.getConnectedAt() != null) {
                    locked.setDurationSeconds(Math.toIntExact(Math.max(
                            0,
                            java.time.Duration.between(locked.getConnectedAt(), now).getSeconds()
                    )));
                } else {
                    locked.setDurationSeconds(0);
                }
                locked.setDisconnectReason(DisconnectReason.SYSTEM_TERMINATED);
                callSessionRepository.save(locked);

                listenerProfileRepository.findByUserId(locked.getListener().getId()).ifPresent(profile -> {
                    profile.setIsOnCall(false);
                    if (wasConnected) {
                        int completed = profile.getTotalCallsCompleted() == null ? 0 : profile.getTotalCallsCompleted();
                        profile.setTotalCallsCompleted(completed + 1);
                    }
                    listenerProfileRepository.save(profile);
                });
                signalingService.sendCallEnded(locked.getId(), DisconnectReason.SYSTEM_TERMINATED.name(), locked.getDurationSeconds());
            });
        }

        return ResponseEntity.ok(Map.of("status", "BLOCKED", "blockedUserId", blocked.getId()));
    }

    @DeleteMapping("/{userId}/blocks/{blockedUserId}")
    @Transactional
    public ResponseEntity<?> unblockUser(
            @PathVariable UUID userId,
            @PathVariable UUID blockedUserId
    ) {
        authenticatedUser.require(userId);
        userBlockRepository.findByBlockerIdAndBlockedId(userId, blockedUserId)
                .ifPresent(userBlockRepository::delete);
        return ResponseEntity.ok(Map.of("status", "UNBLOCKED", "blockedUserId", blockedUserId));
    }

    @GetMapping("/{userId}/blocks")
    @Transactional(readOnly = true)
    public ResponseEntity<List<Map<String, Object>>> getBlockedUsers(@PathVariable UUID userId) {
        authenticatedUser.require(userId);
        return ResponseEntity.ok(userBlockRepository.findByBlockerIdOrderByCreatedAtDesc(userId).stream()
                .map(block -> Map.<String, Object>of(
                        "userId", block.getBlocked().getId(),
                        "nickname", block.getBlocked().getNickname(),
                        "createdAt", block.getCreatedAt()
                ))
                .toList());
    }

    @PostMapping("/{userId}/reports")
    @Transactional
    public ResponseEntity<?> reportUser(
            @PathVariable UUID userId,
            @Valid @RequestBody ReportUserRequest request
    ) {
        authenticatedUser.require(userId);
        if (userId.equals(request.getReportedUserId())) {
            return ResponseEntity.badRequest().body(Map.of("message", "You cannot report yourself"));
        }
        User reporter = userRepository.findById(userId).orElse(null);
        User reported = userRepository.findById(request.getReportedUserId()).orElse(null);
        if (reporter == null || reported == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "User not found"));
        }
        UserReport report = userReportRepository.save(UserReport.builder()
                .reporter(reporter)
                .reportedUser(reported)
                .reason(request.getReason().trim())
                .details(request.getDetails())
                .build());
        return ResponseEntity.ok(Map.of("reportId", report.getId(), "status", report.getStatus()));
    }

    @Data
    public static class BlockUserRequest {
        @NotNull
        private UUID blockedUserId;
    }

    @Data
    public static class ReportUserRequest {
        @NotNull
        private UUID reportedUserId;
        @NotBlank
        @Size(max = 40)
        private String reason;
        @Size(max = 1000)
        private String details;
    }
}
