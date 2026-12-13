package com.letsconnect.app.controller;

import com.letsconnect.app.model.entity.ListenerProfile;
import com.letsconnect.app.model.entity.User;
import com.letsconnect.app.model.enums.KycStatus;
import com.letsconnect.app.model.enums.UserRole;
import com.letsconnect.app.model.enums.CallStatus;
import com.letsconnect.app.model.enums.TransactionType;
import com.letsconnect.app.repository.CallSessionRepository;
import com.letsconnect.app.repository.CategoryRepository;
import com.letsconnect.app.repository.CoinTransactionRepository;
import com.letsconnect.app.repository.ListenerProfileRepository;
import com.letsconnect.app.repository.UserRepository;
import com.letsconnect.app.service.AuthenticatedUser;
import com.letsconnect.app.service.PayoutService;
import com.letsconnect.app.service.PrivacyService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.ZonedDateTime;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping({"/api/listeners", "/api/v1/listeners"})
@RequiredArgsConstructor
public class ListenerController {

    private final ListenerProfileRepository listenerProfileRepository;
    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;
    private final AuthenticatedUser authenticatedUser;
    private final CallSessionRepository callSessionRepository;
    private final PrivacyService privacyService;
    private final CoinTransactionRepository coinTransactionRepository;
    private final PayoutService payoutService;

    @GetMapping("/me")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getMyListenerProfile() {
        UUID userId = authenticatedUser.currentUserId();
        return listenerProfileRepository.findByUserId(userId)
                .<ResponseEntity<?>>map(profile -> ResponseEntity.ok(listenerResponse(profile, userId)))
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @GetMapping("/me/incoming-calls")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getMyIncomingCalls() {
        UUID userId = authenticatedUser.currentUserId();
        ListenerProfile profile = listenerProfileRepository.findByUserId(userId).orElse(null);
        if (profile == null || profile.getKycStatus() != KycStatus.VERIFIED) {
            return ResponseEntity.status(403).body(Map.of("message", "Verified listener access is required"));
        }
        if (!Boolean.TRUE.equals(profile.getIsOnline()) || Boolean.TRUE.equals(profile.getIsOnCall())) {
            return ResponseEntity.ok(List.of());
        }
        return ResponseEntity.ok(callSessionRepository
                .findByListenerIdAndStatusOrderByInitiatedAtDesc(userId, CallStatus.RINGING)
                .stream()
                .map(call -> {
                    boolean canViewPhoto = privacyService.canViewPhoto(call.getCaller(), userId);
                    Map<String, Object> row = new java.util.LinkedHashMap<>();
                    row.put("callSessionId", call.getId());
                    row.put("callerNickname", call.getCaller().getNickname());
                    row.put("callerAvatarUrl", canViewPhoto ? call.getCaller().getAvatarUrl() : null);
                    row.put("photoHidden", !canViewPhoto);
                    row.put("categoryName", call.getCategory() == null ? "Conversation" : call.getCategory().getName());
                    row.put("ratePerMinuteCoins", call.getRatePerMinuteCoins());
                    row.put("initiatedAt", call.getInitiatedAt());
                    return row;
                })
                .toList());
    }

    @GetMapping("/me/earnings")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getMyEarnings(
            @RequestParam(required = false) String fromDate,
            @RequestParam(required = false) String toDate,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size
    ) {
        UUID userId = authenticatedUser.currentUserId();
        ZonedDateTime from = null;
        ZonedDateTime to = null;
        if (fromDate != null && !fromDate.isBlank()) {
            from = LocalDate.parse(fromDate).atStartOfDay().atZone(ZoneOffset.UTC);
        }
        if (toDate != null && !toDate.isBlank()) {
            to = LocalDate.parse(toDate).plusDays(1).atStartOfDay().minusNanos(1).atZone(ZoneOffset.UTC);
        }
        long earnedInPeriod = coinTransactionRepository.sumAmountByUserAndType(
                userId,
                TransactionType.CALL_CREDIT_EARNING,
                from,
                to
        );
        var summary = new java.util.LinkedHashMap<>(payoutService.earningSummary(userId));
        summary.put("periodGrossEarningsCoins", earnedInPeriod);
        summary.put("history", coinTransactionRepository.findByUserAndTypeBetween(
                userId,
                TransactionType.CALL_CREDIT_EARNING,
                from,
                to,
                org.springframework.data.domain.PageRequest.of(page, size)
        ).stream().map(transaction -> {
            Map<String, Object> row = new java.util.LinkedHashMap<>();
            row.put("transactionId", transaction.getId());
            row.put("amountCoins", transaction.getAmount());
            row.put("createdAt", transaction.getCreatedAt());
            row.put("callReference", transaction.getReferenceId());
            row.put("transactionReference", transaction.getReferenceId());
            row.put("description", transaction.getDescription());
            return row;
        }).toList());
        return ResponseEntity.ok(summary);
    }

    @GetMapping
    @Transactional(readOnly = true)
    public ResponseEntity<List<Map<String, Object>>> getListeners(
            @RequestParam(required = false) Integer categoryId,
            @RequestParam(required = false) Boolean isOnline
    ) {
        UUID viewerId = authenticatedUser.currentUserId();
        List<ListenerProfile> listeners = listenerProfileRepository.findFilteredListeners(
                KycStatus.VERIFIED,
                categoryId,
                isOnline
        );
        return ResponseEntity.ok(listeners.stream()
                .filter(profile -> privacyService.canViewProfile(profile.getUser(), viewerId))
                .map(profile -> listenerResponse(profile, viewerId))
                .toList());
    }

    @GetMapping("/{userId}")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getListenerByUserId(@PathVariable UUID userId) {
        UUID viewerId = authenticatedUser.currentUserId();
        ListenerProfile profile = listenerProfileRepository.findByUserId(userId).orElse(null);
        if (profile == null) {
            return ResponseEntity.notFound().build();
        }
        if (!privacyService.canViewProfile(profile.getUser(), viewerId)) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(listenerResponse(profile, viewerId));
    }

    @PostMapping("/apply")
    @Transactional
    public ResponseEntity<?> applyAsListener(@Valid @RequestBody ListenerApplicationRequest request) {
        authenticatedUser.require(request.getUserId());
        User user = userRepository.findById(request.getUserId()).orElse(null);
        if (user == null) {
            return ResponseEntity.notFound().build();
        }
        List<com.letsconnect.app.model.entity.Category> categories =
                categoryRepository.findAllById(request.getCategoryIds());
        if (categories.size() != request.getCategoryIds().stream().distinct().count()
                || categories.stream().anyMatch(category -> !Boolean.TRUE.equals(category.getIsActive()))) {
            return ResponseEntity.badRequest().body(Map.of("message", "One or more categories are invalid"));
        }

        ListenerProfile profile = listenerProfileRepository.findByUserId(user.getId()).orElse(null);
        if (profile != null && profile.getKycStatus() == KycStatus.VERIFIED) {
            return ResponseEntity.badRequest().body(Map.of("message", "Verified listener profile cannot be reapplied"));
        }
        if (profile == null) {
            profile = ListenerProfile.builder().user(user).build();
        }
        profile.setBio(request.getBio());
        profile.setVoiceIntroUrl(request.getVoiceIntroUrl());
        profile.setPricePerMinuteCoins(request.getPricePerMinuteCoins());
        profile.setPayoutUpiId(request.getPayoutUpiId());
        profile.getCategories().clear();
        profile.getCategories().addAll(categories);
        profile.setKycStatus(KycStatus.PENDING);
        profile.setIsOnline(false);
        listenerProfileRepository.save(profile);
        user.setRole(UserRole.LISTENER);
        userRepository.save(user);
        return ResponseEntity.ok(Map.of("status", "PENDING", "listenerId", profile.getId()));
    }

    @PostMapping("/{userId}/toggle-online")
    @Transactional
    public ResponseEntity<?> toggleOnline(@PathVariable UUID userId) {
        authenticatedUser.require(userId);
        ListenerProfile profile = listenerProfileRepository.findByUserId(userId)
                .orElseThrow(() -> new IllegalArgumentException("Listener profile not found for user: " + userId));

        if (profile.getKycStatus() != KycStatus.VERIFIED) {
            return ResponseEntity.status(403).body("Listener account is not verified");
        }
        profile.setIsOnline(!Boolean.TRUE.equals(profile.getIsOnline()));
        profile.setLastSeenAt(ZonedDateTime.now());
        listenerProfileRepository.save(profile);

        return ResponseEntity.ok(listenerResponse(profile, userId));
    }

    /**
     * Updates the 5-10s Voice Intro Snippet audio URL for the listener.
     */
    @PostMapping("/{userId}/voice-intro")
    @Transactional
    public ResponseEntity<?> updateVoiceIntro(
            @PathVariable UUID userId,
            @RequestBody VoiceIntroRequest request
    ) {
        authenticatedUser.require(userId);
        ListenerProfile profile = listenerProfileRepository.findByUserId(userId)
                .orElseThrow(() -> new IllegalArgumentException("Listener profile not found for user: " + userId));

        profile.setVoiceIntroUrl(request.getVoiceIntroUrl());
        listenerProfileRepository.save(profile);

        return ResponseEntity.ok(listenerResponse(profile, userId));
    }

    @Data
    public static class VoiceIntroRequest {
        private String voiceIntroUrl;
    }

    @Data
    public static class ListenerApplicationRequest {
        @NotNull
        private UUID userId;
        @Size(max = 2000)
        private String bio;
        @Size(max = 2000)
        private String voiceIntroUrl;
        @Min(1)
        @Max(10000)
        private int pricePerMinuteCoins = 10;
        @Size(max = 100)
        private String payoutUpiId;
        @NotEmpty
        @Size(max = 10)
        private List<Integer> categoryIds;
    }

    private Map<String, Object> listenerResponse(ListenerProfile profile, UUID viewerId) {
        boolean canViewPhoto = privacyService.canViewPhoto(profile.getUser(), viewerId);
        boolean canViewOnline = privacyService.canViewOnlineStatus(profile.getUser(), viewerId);
        Map<String, Object> response = new java.util.HashMap<>();
        response.put("listenerId", profile.getId());
        response.put("userId", profile.getUser().getId());
        response.put("nickname", profile.getUser().getNickname());
        response.put("avatarUrl", canViewPhoto ? profile.getUser().getAvatarUrl() : null);
        response.put("photoHidden", !canViewPhoto);
        response.put("languages", profile.getUser().getPreferredLanguages());
        response.put("bio", profile.getBio());
        response.put("voiceIntroUrl", profile.getVoiceIntroUrl());
        response.put("pricePerMinuteCoins", profile.getPricePerMinuteCoins());
        response.put("isOnline", canViewOnline ? profile.getIsOnline() : false);
        response.put("isOnCall", canViewOnline ? profile.getIsOnCall() : false);
        response.put("ratingAvg", profile.getRatingAvg());
        response.put("totalReviews", profile.getTotalReviews());
        response.put("totalCallsCompleted", profile.getTotalCallsCompleted());
        response.put("kycStatus", profile.getKycStatus());
        response.put("categories", profile.getCategories().stream()
                .map(category -> Map.of("id", category.getId(), "name", category.getName(), "slug", category.getSlug()))
                .toList());
        return response;
    }
}
