package com.letsconnect.app.controller;

import com.letsconnect.app.model.entity.*;
import com.letsconnect.app.model.enums.*;
import com.letsconnect.app.repository.*;
import com.letsconnect.app.service.CallSignalingService;
import com.letsconnect.app.service.WalletService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.ZonedDateTime;
import java.util.*;

@RestController
@RequestMapping({"/api/admin", "/api/v1/admin"})
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {
    private static final Set<String> ALLOWED_LEAD_STATUSES = Set.of(
            "PENDING_REVIEW", "CONTACTED", "APPROVED", "REJECTED"
    );

    private final ListenerProfileRepository listenerProfileRepository;
    private final UserRepository userRepository;
    private final UserReportRepository userReportRepository;
    private final ExpertLeadRepository expertLeadRepository;
    private final WalletRepository walletRepository;
    private final CallSessionRepository callSessionRepository;
    private final CoinTransactionRepository coinTransactionRepository;
    private final HostPayoutRequestRepository payoutRequestRepository;
    private final CoinPackageRepository coinPackageRepository;
    private final GiftRepository giftRepository;
    private final CategoryRepository categoryRepository;
    private final WalletService walletService;
    private final CallSignalingService callSignalingService;

    @GetMapping("/overview")
    @Transactional(readOnly = true)
    public ResponseEntity<Map<String, Object>> getOverview() {
        List<User> users = userRepository.findAll();
        List<ListenerProfile> hosts = listenerProfileRepository.findAll();
        List<Wallet> wallets = walletRepository.findAll();
        List<CallSession> calls = callSessionRepository.findAll();
        List<UserReport> reports = userReportRepository.findAll();
        List<ExpertLead> leads = expertLeadRepository.findAll();
        List<HostPayoutRequest> payouts = payoutRequestRepository.findAll();

        long activeUsers = users.stream().filter(u -> u.getStatus() == UserStatus.ACTIVE).count();
        long bannedUsers = users.stream().filter(u -> u.getStatus() == UserStatus.BANNED || u.getStatus() == UserStatus.SUSPENDED).count();
        long verifiedHosts = hosts.stream().filter(h -> h.getKycStatus() == KycStatus.VERIFIED).count();
        long onlineHosts = hosts.stream().filter(h -> h.getKycStatus() == KycStatus.VERIFIED && Boolean.TRUE.equals(h.getIsOnline())).count();
        long onCallHosts = hosts.stream().filter(h -> Boolean.TRUE.equals(h.getIsOnCall())).count();
        long pendingHosts = hosts.stream().filter(h -> h.getKycStatus() == KycStatus.PENDING).count();
        long openReports = reports.stream().filter(r -> "OPEN".equals(r.getStatus())).count();
        long pendingLeads = leads.stream().filter(l -> "PENDING_REVIEW".equals(l.getStatus())).count();
        long pendingPayouts = payouts.stream().filter(p -> p.getStatus() == PayoutStatus.PENDING || p.getStatus() == PayoutStatus.APPROVED).count();
        long pendingPayoutCoins = payouts.stream()
                .filter(p -> p.getStatus() == PayoutStatus.PENDING || p.getStatus() == PayoutStatus.APPROVED)
                .mapToLong(p -> p.getCoinsRequested() == null ? 0L : p.getCoinsRequested())
                .sum();
        long totalPaidOutCoins = payouts.stream()
                .filter(p -> p.getStatus() == PayoutStatus.PAID)
                .mapToLong(p -> p.getCoinsRequested() == null ? 0L : p.getCoinsRequested())
                .sum();

        long totalWalletCoins = wallets.stream().mapToLong(w -> w.getCoinBalance() == null ? 0L : w.getCoinBalance()).sum();
        long totalHostEarnedCoins = wallets.stream().mapToLong(w -> w.getEarnedCoinsBalance() == null ? 0L : w.getEarnedCoinsBalance()).sum();
        long totalCoinsCharged = calls.stream().mapToLong(c -> c.getTotalCoinsCharged() == null ? 0L : c.getTotalCoinsCharged()).sum();
        long totalPlatformCommission = calls.stream().mapToLong(c -> c.getPlatformCommissionCoins() == null ? 0L : c.getPlatformCommissionCoins()).sum();
        long totalCallSeconds = calls.stream().mapToLong(c -> c.getDurationSeconds() == null ? 0L : c.getDurationSeconds()).sum();

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("totalUsers", users.size());
        summary.put("activeUsers", activeUsers);
        summary.put("restrictedUsers", bannedUsers);
        summary.put("verifiedHosts", verifiedHosts);
        summary.put("onlineHosts", onlineHosts);
        summary.put("onCallHosts", onCallHosts);
        summary.put("pendingHostApplications", pendingHosts);
        summary.put("pendingPayoutsCount", pendingPayouts);
        summary.put("pendingPayoutsCoins", pendingPayoutCoins);
        summary.put("totalPaidOutCoins", totalPaidOutCoins);
        summary.put("openReports", openReports);
        summary.put("totalReports", reports.size());
        summary.put("pendingLeads", pendingLeads);
        summary.put("totalLeads", leads.size());
        summary.put("totalCalls", calls.size());
        summary.put("totalCallMinutes", Math.round(totalCallSeconds / 60.0));
        summary.put("totalCoinsCharged", totalCoinsCharged);
        summary.put("totalPlatformCommission", totalPlatformCommission);
        summary.put("totalWalletCoins", totalWalletCoins);
        summary.put("totalHostEarnedCoins", totalHostEarnedCoins);
        return ResponseEntity.ok(summary);
    }

    // --- Host Payout / Money Withdrawal Requests ---

    @GetMapping("/payouts")
    @Transactional(readOnly = true)
    public ResponseEntity<List<Map<String, Object>>> getPayoutRequests(
            @RequestParam(required = false) PayoutStatus status
    ) {
        List<HostPayoutRequest> list = status == null
                ? payoutRequestRepository.findAllByOrderByCreatedAtDesc()
                : payoutRequestRepository.findByStatusOrderByCreatedAtDesc(status);

        return ResponseEntity.ok(list.stream().map(this::toPayoutDto).toList());
    }

    @PatchMapping("/payouts/{payoutId}")
    @Transactional
    public ResponseEntity<?> processPayoutRequest(
            @PathVariable UUID payoutId,
            @Valid @RequestBody UpdatePayoutStatusRequest request
    ) {
        HostPayoutRequest payout = payoutRequestRepository.findById(payoutId).orElse(null);
        if (payout == null) {
            return ResponseEntity.notFound().build();
        }
        if (payout.getStatus() == PayoutStatus.PAID || payout.getStatus() == PayoutStatus.REJECTED) {
            return ResponseEntity.badRequest().body(Map.of("message", "Finalized payouts cannot be changed"));
        }
        if (request.getStatus() == PayoutStatus.PENDING) {
            return ResponseEntity.badRequest().body(Map.of("message", "Status must be APPROVED, PAID, or REJECTED"));
        }

        if (request.getStatus() == PayoutStatus.PAID) {
            if (request.getTransactionReference() == null || request.getTransactionReference().isBlank()) {
                return ResponseEntity.badRequest().body(Map.of("message", "Enter UPI UTR / transaction reference when marking Paid"));
            }
            payout.setTransactionReference(request.getTransactionReference().trim());
        }

        if (request.getAdminNotes() != null) {
            payout.setAdminNotes(request.getAdminNotes().trim());
        }

        payout.setStatus(request.getStatus());
        payout.setProcessedAt(ZonedDateTime.now());
        payoutRequestRepository.save(payout);

        if (request.getStatus() == PayoutStatus.REJECTED) {
            walletService.refundEarnedCoinsFromRejectedPayout(
                    payout.getUser().getId(),
                    payout.getCoinsRequested(),
                    "PAYOUT_REFUND_" + payout.getId(),
                    "Refunded rejected UPI payout request" +
                            (payout.getAdminNotes() != null && !payout.getAdminNotes().isBlank()
                                    ? ": " + payout.getAdminNotes() : "")
            );
        }

        return ResponseEntity.ok(toPayoutDto(payout));
    }

    // --- Coin Packages Catalog ---

    @GetMapping("/packages")
    @Transactional(readOnly = true)
    public ResponseEntity<List<CoinPackage>> getAllCoinPackages() {
        return ResponseEntity.ok(
                coinPackageRepository.findAll().stream()
                        .sorted(Comparator.comparing(CoinPackage::getCoinAmount))
                        .toList()
        );
    }

    @PostMapping("/packages")
    @Transactional
    public ResponseEntity<?> createCoinPackage(@Valid @RequestBody SaveCoinPackageRequest request) {
        CoinPackage saved = coinPackageRepository.save(
                CoinPackage.builder()
                        .playProductId(request.getPlayProductId().trim())
                        .displayTitle(request.getDisplayTitle().trim())
                        .coinAmount(request.getCoinAmount())
                        .bonusCoins(request.getBonusCoins() == null ? 0 : request.getBonusCoins())
                        .priceInInr(request.getPriceInInr())
                        .isActive(request.getIsActive() == null || request.getIsActive())
                        .build()
        );
        return ResponseEntity.ok(saved);
    }

    @PatchMapping("/packages/{packageId}")
    @Transactional
    public ResponseEntity<?> updateCoinPackage(
            @PathVariable Integer packageId,
            @Valid @RequestBody UpdateCoinPackageRequest request
    ) {
        CoinPackage pack = coinPackageRepository.findById(packageId).orElse(null);
        if (pack == null) {
            return ResponseEntity.notFound().build();
        }
        if (request.getDisplayTitle() != null && !request.getDisplayTitle().isBlank()) {
            pack.setDisplayTitle(request.getDisplayTitle().trim());
        }
        if (request.getCoinAmount() != null) {
            pack.setCoinAmount(request.getCoinAmount());
        }
        if (request.getBonusCoins() != null) {
            pack.setBonusCoins(request.getBonusCoins());
        }
        if (request.getPriceInInr() != null) {
            pack.setPriceInInr(request.getPriceInInr());
        }
        if (request.getIsActive() != null) {
            pack.setIsActive(request.getIsActive());
        }
        return ResponseEntity.ok(coinPackageRepository.save(pack));
    }

    // --- Virtual Gifts Catalog ---

    @GetMapping("/gifts")
    @Transactional(readOnly = true)
    public ResponseEntity<List<Gift>> getAllGifts() {
        return ResponseEntity.ok(
                giftRepository.findAll().stream()
                        .sorted(Comparator.comparing(Gift::getCoinPrice))
                        .toList()
        );
    }

    @PostMapping("/gifts")
    @Transactional
    public ResponseEntity<?> createGift(@Valid @RequestBody SaveGiftRequest request) {
        Gift saved = giftRepository.save(
                Gift.builder()
                        .name(request.getName().trim())
                        .emoji(request.getEmoji().trim())
                        .coinPrice(request.getCoinPrice())
                        .isActive(request.getIsActive() == null || request.getIsActive())
                        .build()
        );
        return ResponseEntity.ok(saved);
    }

    @PatchMapping("/gifts/{giftId}")
    @Transactional
    public ResponseEntity<?> updateGift(
            @PathVariable Integer giftId,
            @Valid @RequestBody UpdateGiftRequest request
    ) {
        Gift gift = giftRepository.findById(giftId).orElse(null);
        if (gift == null) {
            return ResponseEntity.notFound().build();
        }
        if (request.getName() != null && !request.getName().isBlank()) {
            gift.setName(request.getName().trim());
        }
        if (request.getEmoji() != null && !request.getEmoji().isBlank()) {
            gift.setEmoji(request.getEmoji().trim());
        }
        if (request.getCoinPrice() != null) {
            gift.setCoinPrice(request.getCoinPrice());
        }
        if (request.getIsActive() != null) {
            gift.setIsActive(request.getIsActive());
        }
        return ResponseEntity.ok(giftRepository.save(gift));
    }

    // --- Topic Categories Catalog ---

    @GetMapping("/categories")
    @Transactional(readOnly = true)
    public ResponseEntity<List<Category>> getAllCategories() {
        return ResponseEntity.ok(
                categoryRepository.findAll().stream()
                        .sorted(Comparator.comparing(Category::getDisplayOrder, Comparator.nullsLast(Comparator.naturalOrder())))
                        .toList()
        );
    }

    @PostMapping("/categories")
    @Transactional
    public ResponseEntity<?> createCategory(@Valid @RequestBody SaveCategoryRequest request) {
        String slug = (request.getSlug() == null || request.getSlug().isBlank())
                ? request.getName().trim().toLowerCase().replaceAll("[^a-z0-9]+", "-")
                : request.getSlug().trim().toLowerCase();
        Category saved = categoryRepository.save(
                Category.builder()
                        .name(request.getName().trim())
                        .slug(slug)
                        .description(request.getDescription())
                        .displayOrder(request.getDisplayOrder() == null ? 0 : request.getDisplayOrder())
                        .isActive(request.getIsActive() == null || request.getIsActive())
                        .build()
        );
        return ResponseEntity.ok(saved);
    }

    @PatchMapping("/categories/{categoryId}")
    @Transactional
    public ResponseEntity<?> updateCategory(
            @PathVariable Integer categoryId,
            @Valid @RequestBody UpdateCategoryRequest request
    ) {
        Category category = categoryRepository.findById(categoryId).orElse(null);
        if (category == null) {
            return ResponseEntity.notFound().build();
        }
        if (request.getName() != null && !request.getName().isBlank()) {
            category.setName(request.getName().trim());
        }
        if (request.getDescription() != null) {
            category.setDescription(request.getDescription());
        }
        if (request.getDisplayOrder() != null) {
            category.setDisplayOrder(request.getDisplayOrder());
        }
        if (request.getIsActive() != null) {
            category.setIsActive(request.getIsActive());
        }
        return ResponseEntity.ok(categoryRepository.save(category));
    }

    // --- Web Expert Leads ---

    @GetMapping("/leads")
    @Transactional(readOnly = true)
    public ResponseEntity<List<ExpertLead>> getExpertLeads(
            @RequestParam(required = false) String status
    ) {
        if (status != null && !status.isBlank()) {
            String normalized = status.trim().toUpperCase();
            if (!ALLOWED_LEAD_STATUSES.contains(normalized)) {
                return ResponseEntity.badRequest().build();
            }
            return ResponseEntity.ok(expertLeadRepository.findByStatusOrderByCreatedAtDesc(normalized, Pageable.unpaged()).getContent());
        }
        return ResponseEntity.ok(expertLeadRepository.findAllByOrderByCreatedAtDesc(Pageable.unpaged()).getContent());
    }

    @PatchMapping("/leads/{leadId}/status")
    @Transactional
    public ResponseEntity<?> updateLeadStatus(
            @PathVariable UUID leadId,
            @RequestBody Map<String, String> body
    ) {
        ExpertLead lead = expertLeadRepository.findById(leadId).orElse(null);
        if (lead == null) {
            return ResponseEntity.notFound().build();
        }
        String newStatus = body.get("status");
        if (newStatus != null && !newStatus.isBlank()) {
            String normalized = newStatus.trim().toUpperCase();
            if (!ALLOWED_LEAD_STATUSES.contains(normalized)) {
                return ResponseEntity.badRequest().body(Map.of("message", "Invalid lead status"));
            }
            lead.setStatus(normalized);
        }
        if (body.containsKey("notes")) {
            lead.setNotes(body.get("notes"));
        }
        lead.setReviewedAt(ZonedDateTime.now());
        expertLeadRepository.save(lead);
        return ResponseEntity.ok(Map.of("leadId", leadId, "status", lead.getStatus()));
    }

    // --- Host Approvals & Rate Control ---

    @GetMapping("/listeners")
    @Transactional(readOnly = true)
    public ResponseEntity<List<Map<String, Object>>> getAllHosts(
            @RequestParam(required = false) KycStatus kycStatus
    ) {
        Map<UUID, Wallet> walletByUser = new HashMap<>();
        for (Wallet w : walletRepository.findAll()) {
            if (w.getUser() != null) {
                walletByUser.put(w.getUser().getId(), w);
            }
        }

        List<Map<String, Object>> hosts = listenerProfileRepository.findAll().stream()
                .filter(profile -> kycStatus == null || profile.getKycStatus() == kycStatus)
                .sorted(Comparator.comparing(
                        ListenerProfile::getCreatedAt,
                        Comparator.nullsLast(Comparator.reverseOrder())
                ))
                .map(profile -> toHostDto(profile, walletByUser.get(profile.getUser().getId())))
                .toList();
        return ResponseEntity.ok(hosts);
    }

    @GetMapping("/listeners/pending")
    @Transactional(readOnly = true)
    public ResponseEntity<List<Map<String, Object>>> getPendingHostApplications() {
        List<Map<String, Object>> pending = listenerProfileRepository.findAll().stream()
                .filter(profile -> profile.getKycStatus() == KycStatus.PENDING)
                .sorted(Comparator.comparing(
                        ListenerProfile::getCreatedAt,
                        Comparator.nullsLast(Comparator.reverseOrder())
                ))
                .map(profile -> toHostDto(profile, walletRepository.findByUserId(profile.getUser().getId()).orElse(null)))
                .toList();
        return ResponseEntity.ok(pending);
    }

    @PatchMapping("/listeners/{userId}/kyc")
    @Transactional
    public ResponseEntity<?> updateListenerKyc(
            @PathVariable UUID userId,
            @Valid @RequestBody UpdateKycRequest request
    ) {
        if (request.getStatus() == KycStatus.PENDING) {
            return ResponseEntity.badRequest().body(Map.of("message", "KYC decision must be VERIFIED or REJECTED"));
        }
        ListenerProfile profile = listenerProfileRepository.findByUserId(userId).orElse(null);
        if (profile == null) {
            return ResponseEntity.notFound().build();
        }
        if (profile.getKycStatus() != KycStatus.PENDING) {
            return ResponseEntity.badRequest().body(Map.of("message", "Only pending applications can be reviewed"));
        }
        profile.setKycStatus(request.getStatus());
        if (request.getStatus() == KycStatus.VERIFIED) {
            if (request.getPricePerMinuteCoins() != null) {
                profile.setPricePerMinuteCoins(request.getPricePerMinuteCoins());
            }
            if (request.getPayoutPercentage() != null) {
                profile.setPayoutPercentage(request.getPayoutPercentage());
            }
            profile.getUser().setRole(UserRole.LISTENER);
            userRepository.save(profile.getUser());
        } else if (request.getStatus() == KycStatus.REJECTED) {
            profile.setIsOnline(false);
            profile.getUser().setRole(UserRole.USER);
            userRepository.save(profile.getUser());
        }
        listenerProfileRepository.save(profile);
        return ResponseEntity.ok(Map.of(
                "userId", userId,
                "kycStatus", profile.getKycStatus(),
                "pricePerMinuteCoins", profile.getPricePerMinuteCoins(),
                "payoutPercentage", profile.getPayoutPercentage()
        ));
    }

    @PatchMapping("/listeners/{userId}/pricing")
    @Transactional
    public ResponseEntity<?> updateHostPricingOrAvailability(
            @PathVariable UUID userId,
            @Valid @RequestBody UpdateHostPricingRequest request
    ) {
        ListenerProfile profile = listenerProfileRepository.findByUserId(userId).orElse(null);
        if (profile == null) {
            return ResponseEntity.notFound().build();
        }
        if (request.getPricePerMinuteCoins() != null) {
            profile.setPricePerMinuteCoins(request.getPricePerMinuteCoins());
        }
        if (request.getPayoutPercentage() != null) {
            profile.setPayoutPercentage(request.getPayoutPercentage());
        }
        if (request.getIsOnline() != null) {
            if (Boolean.TRUE.equals(request.getIsOnline()) && profile.getKycStatus() != KycStatus.VERIFIED) {
                return ResponseEntity.badRequest().body(Map.of("message", "Only verified hosts can be set online"));
            }
            profile.setIsOnline(request.getIsOnline());
        }
        listenerProfileRepository.save(profile);
        return ResponseEntity.ok(toHostDto(profile, walletRepository.findByUserId(userId).orElse(null)));
    }

    // --- Users & Wallets ---

    @GetMapping("/users")
    @Transactional(readOnly = true)
    public ResponseEntity<List<Map<String, Object>>> getUsers(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) UserRole role
    ) {
        String normalizedSearch = search == null ? "" : search.trim().toLowerCase();
        Map<UUID, Wallet> walletByUser = new HashMap<>();
        for (Wallet w : walletRepository.findAll()) {
            if (w.getUser() != null) {
                walletByUser.put(w.getUser().getId(), w);
            }
        }

        List<Map<String, Object>> result = userRepository.findAll().stream()
                .filter(u -> role == null || u.getRole() == role)
                .filter(u -> normalizedSearch.isEmpty()
                        || (u.getNickname() != null && u.getNickname().toLowerCase().contains(normalizedSearch))
                        || (u.getPhoneNumber() != null && u.getPhoneNumber().toLowerCase().contains(normalizedSearch)))
                .sorted(Comparator.comparing(
                        User::getCreatedAt,
                        Comparator.nullsLast(Comparator.reverseOrder())
                ))
                .map(u -> {
                    Wallet w = walletByUser.get(u.getId());
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("userId", u.getId());
                    row.put("nickname", u.getNickname());
                    row.put("phoneNumber", u.getPhoneNumber());
                    row.put("gender", u.getGender());
                    row.put("languages", u.getPreferredLanguages() == null ? List.of() : u.getPreferredLanguages());
                    row.put("role", u.getRole());
                    row.put("status", u.getStatus());
                    row.put("coinBalance", w == null ? 0L : w.getCoinBalance());
                    row.put("earnedCoinsBalance", w == null ? 0L : w.getEarnedCoinsBalance());
                    row.put("createdAt", u.getCreatedAt());
                    return row;
                })
                .toList();
        return ResponseEntity.ok(result);
    }

    @PatchMapping("/users/{userId}/status")
    @Transactional
    public ResponseEntity<?> updateUserStatus(
            @PathVariable UUID userId,
            @Valid @RequestBody UpdateUserStatusRequest request
    ) {
        User user = userRepository.findById(userId).orElse(null);
        if (user == null) {
            return ResponseEntity.notFound().build();
        }
        user.setStatus(request.getStatus());
        userRepository.save(user);

        if (request.getStatus() != UserStatus.ACTIVE) {
            listenerProfileRepository.findByUserId(userId).ifPresent(profile -> {
                profile.setIsOnline(false);
                profile.setIsOnCall(false);
                listenerProfileRepository.save(profile);
            });
        }
        return ResponseEntity.ok(Map.of(
                "userId", userId,
                "status", user.getStatus()
        ));
    }

    @PostMapping("/users/{userId}/wallet-adjust")
    @Transactional
    public ResponseEntity<?> adjustUserWallet(
            @PathVariable UUID userId,
            @Valid @RequestBody WalletAdjustRequest request
    ) {
        User user = userRepository.findById(userId).orElse(null);
        if (user == null) {
            return ResponseEntity.notFound().build();
        }
        walletService.getOrCreateWallet(user);

        String note = (request.getReason() == null || request.getReason().isBlank())
                ? "Admin manual adjustment"
                : request.getReason().trim();
        String refId = "ADMIN_" + System.currentTimeMillis();

        if ("CREDIT".equalsIgnoreCase(request.getAction())) {
            walletService.creditCoins(userId, request.getCoins(), TransactionType.ADMIN_CREDIT, refId, note);
        } else if ("DEBIT".equalsIgnoreCase(request.getAction())) {
            boolean ok = walletService.debitCoins(userId, request.getCoins(), TransactionType.ADMIN_DEBIT, refId, note);
            if (!ok) {
                return ResponseEntity.badRequest().body(Map.of("message", "Insufficient wallet balance for debit"));
            }
        } else {
            return ResponseEntity.badRequest().body(Map.of("message", "Action must be CREDIT or DEBIT"));
        }

        return ResponseEntity.ok(Map.of(
                "userId", userId,
                "coinBalance", walletService.getBalance(userId),
                "action", request.getAction().toUpperCase(),
                "coins", request.getCoins()
        ));
    }

    // --- Voice Calls & Force End ---

    @GetMapping("/calls")
    @Transactional(readOnly = true)
    public ResponseEntity<List<Map<String, Object>>> getRecentCalls() {
        List<Map<String, Object>> calls = callSessionRepository.findAll().stream()
                .sorted(Comparator.comparing(
                        CallSession::getInitiatedAt,
                        Comparator.nullsLast(Comparator.reverseOrder())
                ))
                .limit(100)
                .map(c -> {
                    Map<String, Object> item = new LinkedHashMap<>();
                    item.put("callSessionId", c.getId());
                    item.put("channelName", c.getChannelName());
                    item.put("callerId", c.getCaller().getId());
                    item.put("callerNickname", c.getCaller().getNickname());
                    item.put("listenerId", c.getListener().getId());
                    item.put("listenerNickname", c.getListener().getNickname());
                    item.put("status", c.getStatus());
                    item.put("ratePerMinuteCoins", c.getRatePerMinuteCoins());
                    item.put("durationSeconds", c.getDurationSeconds());
                    item.put("totalCoinsCharged", c.getTotalCoinsCharged());
                    item.put("listenerCoinsEarned", c.getListenerCoinsEarned());
                    item.put("platformCommissionCoins", c.getPlatformCommissionCoins());
                    item.put("disconnectReason", c.getDisconnectReason());
                    item.put("initiatedAt", c.getInitiatedAt());
                    item.put("endedAt", c.getEndedAt());
                    return item;
                })
                .toList();
        return ResponseEntity.ok(calls);
    }

    @PostMapping("/calls/{callId}/force-end")
    @Transactional
    public ResponseEntity<?> forceEndCall(@PathVariable UUID callId) {
        CallSession session = callSessionRepository.findByIdForUpdate(callId).orElse(null);
        if (session == null) {
            return ResponseEntity.notFound().build();
        }
        if (session.getStatus() != CallStatus.RINGING && session.getStatus() != CallStatus.CONNECTED) {
            return ResponseEntity.badRequest().body(Map.of("message", "Call is already ended"));
        }

        boolean wasConnected = session.getStatus() == CallStatus.CONNECTED;
        session.setStatus(wasConnected ? CallStatus.COMPLETED : CallStatus.MISSED);
        session.setEndedAt(ZonedDateTime.now());
        if (wasConnected && session.getConnectedAt() != null) {
            session.setDurationSeconds(Math.toIntExact(Math.max(
                    0,
                    Duration.between(session.getConnectedAt(), session.getEndedAt()).getSeconds()
            )));
        }
        session.setDisconnectReason(DisconnectReason.SYSTEM_TERMINATED);
        callSessionRepository.save(session);

        listenerProfileRepository.findByUserId(session.getListener().getId()).ifPresent(profile -> {
            profile.setIsOnCall(false);
            if (wasConnected) {
                int completed = profile.getTotalCallsCompleted() == null ? 0 : profile.getTotalCallsCompleted();
                profile.setTotalCallsCompleted(completed + 1);
            }
            listenerProfileRepository.save(profile);
        });

        int finalDuration = session.getDurationSeconds() != null ? session.getDurationSeconds() : 0;
        callSignalingService.sendCallEnded(session.getId(), DisconnectReason.SYSTEM_TERMINATED.name(), finalDuration);
        return ResponseEntity.ok(Map.of("callSessionId", callId, "status", session.getStatus()));
    }

    @GetMapping("/transactions")
    @Transactional(readOnly = true)
    public ResponseEntity<List<Map<String, Object>>> getRecentTransactions() {
        List<Map<String, Object>> txs = coinTransactionRepository.findAll().stream()
                .sorted(Comparator.comparing(
                        CoinTransaction::getCreatedAt,
                        Comparator.nullsLast(Comparator.reverseOrder())
                ))
                .limit(100)
                .map(tx -> {
                    Map<String, Object> item = new LinkedHashMap<>();
                    item.put("id", tx.getId());
                    item.put("userId", tx.getUser().getId());
                    item.put("userNickname", tx.getUser().getNickname());
                    item.put("userPhone", tx.getUser().getPhoneNumber());
                    item.put("amount", tx.getAmount());
                    item.put("balanceAfter", tx.getBalanceAfter());
                    item.put("type", tx.getTransactionType());
                    item.put("referenceId", tx.getReferenceId());
                    item.put("description", tx.getDescription());
                    item.put("createdAt", tx.getCreatedAt());
                    return item;
                })
                .toList();
        return ResponseEntity.ok(txs);
    }

    // --- Safety Reports ---

    @GetMapping("/reports")
    @Transactional(readOnly = true)
    public ResponseEntity<List<Map<String, Object>>> getReports(
            @RequestParam(defaultValue = "OPEN") String status
    ) {
        if (!List.of("OPEN", "REVIEWED", "ACTIONED").contains(status)) {
            return ResponseEntity.badRequest().build();
        }
        List<Map<String, Object>> reports = userReportRepository.findAll().stream()
                .filter(report -> status.equals(report.getStatus()))
                .sorted(Comparator.comparing(
                        UserReport::getCreatedAt,
                        Comparator.nullsLast(Comparator.reverseOrder())
                ))
                .map(this::reportResponse)
                .toList();
        return ResponseEntity.ok(reports);
    }

    @PatchMapping("/reports/{reportId}")
    @Transactional
    public ResponseEntity<?> updateReport(
            @PathVariable UUID reportId,
            @Valid @RequestBody UpdateReportRequest request
    ) {
        UserReport report = userReportRepository.findById(reportId).orElse(null);
        if (report == null) {
            return ResponseEntity.notFound().build();
        }
        report.setStatus(request.getStatus().name());
        userReportRepository.save(report);
        return ResponseEntity.ok(Map.of("reportId", reportId, "status", report.getStatus()));
    }

    // --- DTO Mappers ---

    private Map<String, Object> toPayoutDto(HostPayoutRequest req) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("id", req.getId());
        item.put("userId", req.getUser().getId());
        item.put("hostName", req.getUser().getNickname());
        item.put("hostPhone", req.getUser().getPhoneNumber());
        item.put("coinsRequested", req.getCoinsRequested());
        item.put("amountInr", req.getAmountInr());
        item.put("upiId", req.getUpiId());
        item.put("status", req.getStatus());
        item.put("transactionReference", req.getTransactionReference());
        item.put("adminNotes", req.getAdminNotes());
        item.put("createdAt", req.getCreatedAt());
        item.put("processedAt", req.getProcessedAt());
        return item;
    }

    private Map<String, Object> toHostDto(ListenerProfile profile, Wallet wallet) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("userId", profile.getUser().getId());
        item.put("fullName", profile.getUser().getNickname());
        item.put("phoneNumber", profile.getUser().getPhoneNumber());
        item.put("gender", profile.getUser().getGender());
        item.put("languages", profile.getUser().getPreferredLanguages() == null ? List.of() : profile.getUser().getPreferredLanguages());
        item.put("preferredTimeSlots", profile.getPreferredTimeSlots());
        item.put("kycStatus", profile.getKycStatus());
        item.put("pricePerMinuteCoins", profile.getPricePerMinuteCoins());
        item.put("payoutPercentage", profile.getPayoutPercentage());
        item.put("isOnline", Boolean.TRUE.equals(profile.getIsOnline()));
        item.put("isOnCall", Boolean.TRUE.equals(profile.getIsOnCall()));
        item.put("ratingAvg", profile.getRatingAvg());
        item.put("totalCallsCompleted", profile.getTotalCallsCompleted());
        item.put("totalMinutesSpoken", profile.getTotalMinutesSpoken());
        item.put("earnedCoinsBalance", wallet == null ? 0L : wallet.getEarnedCoinsBalance());
        item.put("createdAt", profile.getCreatedAt());
        return item;
    }

    private Map<String, Object> reportResponse(UserReport report) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("reportId", report.getId());
        item.put("reporterId", report.getReporter().getId());
        item.put("reporterNickname", report.getReporter().getNickname());
        item.put("reportedUserId", report.getReportedUser().getId());
        item.put("reportedNickname", report.getReportedUser().getNickname());
        item.put("reportedUserStatus", report.getReportedUser().getStatus());
        item.put("reason", report.getReason());
        item.put("details", report.getDetails() == null ? "" : report.getDetails());
        item.put("status", report.getStatus());
        item.put("createdAt", report.getCreatedAt());
        return item;
    }

    // --- Request Payloads ---

    @Data
    public static class UpdatePayoutStatusRequest {
        @NotNull
        private PayoutStatus status;
        private String transactionReference;
        private String adminNotes;
    }

    @Data
    public static class SaveCoinPackageRequest {
        @NotBlank
        private String playProductId;
        @NotBlank
        private String displayTitle;
        @NotNull
        @Min(1)
        private Integer coinAmount;
        @Min(0)
        private Integer bonusCoins;
        @NotNull
        @DecimalMin("1.00")
        private BigDecimal priceInInr;
        private Boolean isActive;
    }

    @Data
    public static class UpdateCoinPackageRequest {
        private String displayTitle;
        @Min(1)
        private Integer coinAmount;
        @Min(0)
        private Integer bonusCoins;
        @DecimalMin("1.00")
        private BigDecimal priceInInr;
        private Boolean isActive;
    }

    @Data
    public static class SaveGiftRequest {
        @NotBlank
        private String name;
        @NotBlank
        private String emoji;
        @NotNull
        @Min(1)
        private Integer coinPrice;
        private Boolean isActive;
    }

    @Data
    public static class UpdateGiftRequest {
        private String name;
        private String emoji;
        @Min(1)
        private Integer coinPrice;
        private Boolean isActive;
    }

    @Data
    public static class SaveCategoryRequest {
        @NotBlank
        private String name;
        private String slug;
        private String description;
        private Integer displayOrder;
        private Boolean isActive;
    }

    @Data
    public static class UpdateCategoryRequest {
        private String name;
        private String description;
        private Integer displayOrder;
        private Boolean isActive;
    }

    @Data
    public static class UpdateKycRequest {
        @NotNull
        private KycStatus status;
        @Min(1)
        @Max(10000)
        private Integer pricePerMinuteCoins;
        @DecimalMin("1.00")
        @DecimalMax("100.00")
        private BigDecimal payoutPercentage;
    }

    @Data
    public static class UpdateHostPricingRequest {
        @Min(1)
        @Max(10000)
        private Integer pricePerMinuteCoins;
        @DecimalMin("1.00")
        @DecimalMax("100.00")
        private BigDecimal payoutPercentage;
        private Boolean isOnline;
    }

    @Data
    public static class UpdateUserStatusRequest {
        @NotNull
        private UserStatus status;
    }

    @Data
    public static class WalletAdjustRequest {
        @NotNull
        private String action;
        @NotNull
        @Min(1)
        @Max(1000000)
        private Long coins;
        private String reason;
    }

    @Data
    public static class UpdateReportRequest {
        @NotNull
        private ReportStatus status;
    }

    public enum ReportStatus {
        REVIEWED,
        ACTIONED
    }
}
