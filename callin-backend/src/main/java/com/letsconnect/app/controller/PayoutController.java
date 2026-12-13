package com.letsconnect.app.controller;

import com.letsconnect.app.model.entity.PayoutRequest;
import com.letsconnect.app.repository.PayoutRequestRepository;
import com.letsconnect.app.service.AuthenticatedUser;
import com.letsconnect.app.service.PayoutService;
import com.letsconnect.app.service.WalletService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping({"/api/payouts", "/api/v1/payouts"})
@RequiredArgsConstructor
public class PayoutController {

    private final PayoutRequestRepository payoutRequestRepository;
    private final WalletService walletService;
    private final AuthenticatedUser authenticatedUser;
    private final PayoutService payoutService;

    @PostMapping("/request")
    @Transactional
    public ResponseEntity<?> requestPayout(
            @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey,
            @Valid @RequestBody CreatePayoutRequest request
    ) {
        UUID userId = authenticatedUser.currentUserId();
        PayoutRequest payout = payoutService.requestPayout(
                userId,
                request.getCoinsToRedeem(),
                request.getUpiId(),
                request.getPanNumber(),
                idempotencyKey
        );

        return ResponseEntity.ok(Map.of(
                "payoutId", payout.getId(),
                "status", payout.getStatus(),
                "grossAmountInr", payout.getGrossAmountInr(),
                "tdsPercentage", payout.getTdsPercentage(),
                "tdsAmountInr", payout.getTdsAmountInr(),
                "netAmountInr", payout.getNetAmountInr(),
                "availableBalanceCoins", walletService.getAvailableEarnedBalance(userId),
                "pendingBalanceCoins", walletService.getReservedEarnedBalance(userId)
        ));
    }

    @GetMapping("/my")
    @Transactional(readOnly = true)
    public ResponseEntity<List<Map<String, Object>>> myPayouts() {
        UUID userId = authenticatedUser.currentUserId();
        List<Map<String, Object>> list = payoutRequestRepository.findByListenerIdOrderByCreatedAtDesc(userId).stream()
                .map(p -> Map.<String, Object>of(
                        "id", p.getId(),
                        "coinsRedeemed", p.getCoinsRedeemed(),
                        "grossAmountInr", p.getGrossAmountInr(),
                        "tdsPercentage", p.getTdsPercentage(),
                        "netAmountInr", p.getNetAmountInr(),
                        "upiId", p.getUpiId(),
                        "status", p.getStatus(),
                        "createdAt", p.getCreatedAt()
                ))
                .toList();
        return ResponseEntity.ok(list);
    }

    @GetMapping("/my/{payoutId}")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getMyPayout(@PathVariable UUID payoutId) {
        UUID userId = authenticatedUser.currentUserId();
        PayoutRequest payout = payoutRequestRepository.findById(payoutId).orElse(null);
        if (payout == null || !payout.getListener().getId().equals(userId)) {
            return ResponseEntity.notFound().build();
        }
        Map<String, Object> response = new java.util.LinkedHashMap<>();
        response.put("id", payout.getId());
        response.put("coinsRedeemed", payout.getCoinsRedeemed());
        response.put("grossAmountInr", payout.getGrossAmountInr());
        response.put("tdsPercentage", payout.getTdsPercentage());
        response.put("tdsAmountInr", payout.getTdsAmountInr());
        response.put("netAmountInr", payout.getNetAmountInr());
        response.put("upiId", payout.getUpiId());
        response.put("status", payout.getStatus());
        response.put("payoutReference", payout.getPayoutReference() == null ? "" : payout.getPayoutReference());
        response.put("rejectionReason", payout.getRejectionReason() == null ? "" : payout.getRejectionReason());
        response.put("failedReason", payout.getFailedReason() == null ? "" : payout.getFailedReason());
        response.put("createdAt", payout.getCreatedAt());
        response.put("processedAt", payout.getProcessedAt());
        return ResponseEntity.ok(response);
    }

    @Data
    public static class CreatePayoutRequest {
        @Min(value = 10, message = "Minimum 10 earned coins required")
        private long coinsToRedeem;

        @NotBlank(message = "UPI ID is required")
        @Pattern(regexp = "^[a-zA-Z0-9._-]+@[a-zA-Z0-9]+$", message = "Invalid UPI ID format")
        private String upiId;

        private String panNumber;
    }
}
