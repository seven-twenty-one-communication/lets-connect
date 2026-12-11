package com.letsconnect.app.controller;

import com.letsconnect.app.model.entity.CoinTransaction;
import com.letsconnect.app.repository.CoinPackageRepository;
import com.letsconnect.app.repository.CoinTransactionRepository;
import com.letsconnect.app.service.GooglePlayBillingService;
import com.letsconnect.app.service.AuthenticatedUser;
import com.letsconnect.app.service.WalletService;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping({"/api/wallet", "/api/v1/me/wallet", "/api/v1/wallet"})
@RequiredArgsConstructor
public class WalletController {

    private final WalletService walletService;
    private final GooglePlayBillingService playBillingService;
    private final CoinTransactionRepository coinTransactionRepository;
    private final CoinPackageRepository coinPackageRepository;
    private final AuthenticatedUser authenticatedUser;

    @GetMapping("/{userId}/balance")
    public ResponseEntity<Map<String, Object>> getBalance(@PathVariable UUID userId) {
        authenticatedUser.require(userId);
        Long balance = walletService.getBalance(userId);
        return ResponseEntity.ok(Map.of(
                "userId", userId,
                "coinBalance", balance
        ));
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> getMyWallet() {
        UUID userId = authenticatedUser.currentUserId();
        Long balance = walletService.getBalance(userId);
        return ResponseEntity.ok(Map.of(
                "userId", userId,
                "coinBalance", balance
        ));
    }

    @GetMapping("/balance")
    public ResponseEntity<Map<String, Object>> getMyWalletBalanceAlias() {
        UUID userId = authenticatedUser.currentUserId();
        Long balance = walletService.getBalance(userId);
        return ResponseEntity.ok(Map.of(
                "userId", userId,
                "coinBalance", balance
        ));
    }

    @GetMapping("/packages")
    public ResponseEntity<List<Map<String, Object>>> getCoinPackages() {
        return ResponseEntity.ok(coinPackageRepository.findByIsActiveTrueOrderByCoinAmountAsc().stream()
                .map(pack -> Map.<String, Object>of(
                        "id", pack.getId(),
                        "playProductId", pack.getPlayProductId(),
                        "coinAmount", pack.getCoinAmount(),
                        "bonusCoins", pack.getBonusCoins(),
                        "priceInInr", pack.getPriceInInr(),
                        "displayTitle", pack.getDisplayTitle()
                ))
                .toList());
    }

    @GetMapping("/{userId}/transactions")
    public ResponseEntity<List<Map<String, Object>>> getTransactions(
            @PathVariable UUID userId,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "50") @Min(1) @Max(100) int size
    ) {
        authenticatedUser.require(userId);
        List<Map<String, Object>> transactions = coinTransactionRepository
                .findByUserIdOrderByCreatedAtDescIdDesc(userId, PageRequest.of(page, size)).stream()
                .map(this::transactionResponse)
                .toList();
        return ResponseEntity.ok(transactions);
    }

    @GetMapping("/transactions")
    public ResponseEntity<List<Map<String, Object>>> getMyTransactions(
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "50") @Min(1) @Max(100) int size
    ) {
        UUID userId = authenticatedUser.currentUserId();
        List<Map<String, Object>> transactions = coinTransactionRepository
                .findByUserIdOrderByCreatedAtDescIdDesc(userId, PageRequest.of(page, size)).stream()
                .map(this::transactionResponse)
                .toList();
        return ResponseEntity.ok(transactions);
    }

    @GetMapping("/transactions/{transactionId}")
    public ResponseEntity<?> getMyTransactionById(@PathVariable UUID transactionId) {
        UUID userId = authenticatedUser.currentUserId();
        CoinTransaction transaction = coinTransactionRepository.findByIdAndUserId(transactionId, userId).orElse(null);
        if (transaction == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(transactionResponse(transaction));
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
                "transactionType", transaction.getTransactionType(),
                "referenceId", transaction.getReferenceId() == null ? "" : transaction.getReferenceId(),
                "description", transaction.getDescription() == null ? "" : transaction.getDescription(),
                "createdAt", transaction.getCreatedAt()
        );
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
}
