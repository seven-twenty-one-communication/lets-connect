package com.letsconnect.app.controller;

import com.letsconnect.app.model.entity.CoinTransaction;
import com.letsconnect.app.model.entity.HostPayoutRequest;
import com.letsconnect.app.model.entity.User;
import com.letsconnect.app.model.enums.PayoutStatus;
import com.letsconnect.app.repository.CoinPackageRepository;
import com.letsconnect.app.repository.CoinTransactionRepository;
import com.letsconnect.app.repository.HostPayoutRequestRepository;
import com.letsconnect.app.repository.ListenerProfileRepository;
import com.letsconnect.app.repository.UserRepository;
import com.letsconnect.app.service.AuthenticatedUser;
import com.letsconnect.app.service.GooglePlayBillingService;
import com.letsconnect.app.service.WalletService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping({"/api/wallet", "/api/v1/me/wallet"})
@RequiredArgsConstructor
public class WalletController {

    private static final long MIN_PAYOUT_COINS = 100L;

    private final WalletService walletService;
    private final GooglePlayBillingService playBillingService;
    private final CoinTransactionRepository coinTransactionRepository;
    private final CoinPackageRepository coinPackageRepository;
    private final HostPayoutRequestRepository payoutRequestRepository;
    private final UserRepository userRepository;
    private final ListenerProfileRepository listenerProfileRepository;
    private final AuthenticatedUser authenticatedUser;

    @GetMapping("/{userId}/balance")
    public ResponseEntity<Map<String, Object>> getBalance(@PathVariable UUID userId) {
        authenticatedUser.require(userId);
        Long balance = walletService.getBalance(userId);
        Long earnedBalance = walletService.getEarnedBalance(userId);
        return ResponseEntity.ok(Map.of(
                "userId", userId,
                "coinBalance", balance,
                "earnedCoinsBalance", earnedBalance
        ));
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> getMyWallet() {
        UUID userId = authenticatedUser.currentUserId();
        Long balance = walletService.getBalance(userId);
        Long earnedBalance = walletService.getEarnedBalance(userId);
        return ResponseEntity.ok(Map.of(
                "userId", userId,
                "coinBalance", balance,
                "earnedCoinsBalance", earnedBalance
        ));
    }

    @GetMapping("/packages")
    public ResponseEntity<List<Map<String, Object>>> getCoinPackages() {
        return ResponseEntity.ok(coinPackageRepository.findByIsActiveTrueOrderByCoinAmountAsc().stream()
                .map(pack -> Map.<String, Object>of(
                        "id", pack.getId(),
                        "productId", pack.getPlayProductId(),
                        "coinAmount", pack.getCoinAmount(),
                        "bonusCoins", pack.getBonusCoins(),
                        "priceInInr", pack.getPriceInInr(),
                        "title", pack.getDisplayTitle()
                ))
                .toList());
    }

    @GetMapping("/{userId}/transactions")
    public ResponseEntity<List<Map<String, Object>>> getTransactions(@PathVariable UUID userId) {
        authenticatedUser.require(userId);
        List<Map<String, Object>> transactions = coinTransactionRepository
                .findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(this::transactionResponse)
                .toList();
        return ResponseEntity.ok(transactions);
    }

    @GetMapping("/transactions")
    public ResponseEntity<List<Map<String, Object>>> getMyTransactions() {
        UUID userId = authenticatedUser.currentUserId();
        List<Map<String, Object>> transactions = coinTransactionRepository
                .findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(this::transactionResponse)
                .toList();
        return ResponseEntity.ok(transactions);
    }

    @GetMapping("/payout-requests")
    @Transactional(readOnly = true)
    public ResponseEntity<List<Map<String, Object>>> getMyPayoutRequests() {
        UUID userId = authenticatedUser.currentUserId();
        return ResponseEntity.ok(
                payoutRequestRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                        .map(this::payoutResponse)
                        .toList()
        );
    }

    @PostMapping("/payout-requests")
    @Transactional
    public ResponseEntity<?> createPayoutRequest(@Valid @RequestBody CreatePayoutRequest request) {
        UUID userId = authenticatedUser.currentUserId();
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        String cleanedUpi = request.getUpiId().trim();
        if (!cleanedUpi.contains("@") || cleanedUpi.length() < 5) {
            return ResponseEntity.badRequest().body(Map.of("message", "Please enter a valid UPI ID (e.g. name@upi)"));
        }
        if (request.getCoinsRequested() < MIN_PAYOUT_COINS) {
            return ResponseEntity.badRequest().body(Map.of("message", "Minimum withdrawal is 100 earned coins"));
        }

        walletService.getOrCreateWallet(user);
        String refId = "PAYOUT_REQ_" + System.currentTimeMillis();
        boolean reserved = walletService.reserveEarnedCoinsForPayout(
                userId,
                request.getCoinsRequested(),
                refId,
                "Host UPI payout request to " + cleanedUpi
        );
        if (!reserved) {
            return ResponseEntity.badRequest().body(Map.of("message", "Insufficient host earned coins balance"));
        }

        listenerProfileRepository.findByUserId(userId).ifPresent(profile -> {
            profile.setPayoutUpiId(cleanedUpi);
            listenerProfileRepository.save(profile);
        });

        HostPayoutRequest saved = payoutRequestRepository.save(
                HostPayoutRequest.builder()
                        .user(user)
                        .coinsRequested(request.getCoinsRequested())
                        .amountInr(BigDecimal.valueOf(request.getCoinsRequested()))
                        .upiId(cleanedUpi)
                        .status(PayoutStatus.PENDING)
                        .build()
        );

        Map<String, Object> body = new LinkedHashMap<>(payoutResponse(saved));
        body.put("earnedCoinsBalance", walletService.getEarnedBalance(userId));
        return ResponseEntity.ok(body);
    }

    /**
     * Production Google Play In-App Purchase Verification Endpoint.
     */
    @PostMapping("/verify-play-purchase")
    public ResponseEntity<?> verifyPlayPurchase(@Valid @RequestBody PlayPurchaseVerificationRequest request) {
        authenticatedUser.require(request.getUserId());
        boolean success = playBillingService.verifyAndCreditPurchase(
                request.getUserId(),
                request.getSignedData(),
                request.getSignature(),
                request.getProductId(),
                request.getOrderId()
        );

        if (success) {
            return ResponseEntity.ok(Map.of(
                    "status", "SUCCESS",
                    "message", "Coins credited successfully",
                    "newBalance", walletService.getBalance(request.getUserId())
            ));
        } else {
            return ResponseEntity.badRequest().body(Map.of(
                    "status", "FAILED",
                    "message", "Invalid or duplicate Google Play purchase receipt"
            ));
        }
    }

    private Map<String, Object> transactionResponse(CoinTransaction transaction) {
        return Map.of(
                "id", transaction.getId(),
                "amount", transaction.getAmount(),
                "balanceAfter", transaction.getBalanceAfter(),
                "type", transaction.getTransactionType(),
                "referenceId", transaction.getReferenceId() == null ? "" : transaction.getReferenceId(),
                "description", transaction.getDescription() == null ? "" : transaction.getDescription(),
                "createdAt", transaction.getCreatedAt()
        );
    }

    private Map<String, Object> payoutResponse(HostPayoutRequest req) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("id", req.getId());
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

    @Data
    public static class PlayPurchaseVerificationRequest {
        @NotNull
        private UUID userId;
        @NotBlank
        private String signedData;
        @NotBlank
        private String signature;
        @NotBlank
        private String productId;
        @NotBlank
        private String orderId;
    }

    @Data
    public static class CreatePayoutRequest {
        @NotNull
        @Min(100)
        private Long coinsRequested;
        @NotBlank
        private String upiId;
    }
}
