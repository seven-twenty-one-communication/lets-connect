package com.letsconnect.app.controller;

import com.letsconnect.app.model.entity.PayoutRequest;
import com.letsconnect.app.model.entity.User;
import com.letsconnect.app.repository.PayoutRequestRepository;
import com.letsconnect.app.repository.UserRepository;
import com.letsconnect.app.service.AuthenticatedUser;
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

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping({"/api/payouts", "/api/v1/payouts"})
@RequiredArgsConstructor
public class PayoutController {

    private final PayoutRequestRepository payoutRequestRepository;
    private final UserRepository userRepository;
    private final WalletService walletService;
    private final AuthenticatedUser authenticatedUser;

    @PostMapping("/request")
    @Transactional
    public ResponseEntity<?> requestPayout(@Valid @RequestBody CreatePayoutRequest request) {
        UUID userId = authenticatedUser.currentUserId();
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        String ref = "PAYOUT_" + UUID.randomUUID();
        boolean debited = walletService.debitEarnedCoinsForPayout(
                userId,
                request.getCoinsToRedeem(),
                ref,
                "UPI payout request to " + request.getUpiId().trim()
        );
        if (!debited) {
            return ResponseEntity.badRequest().body(Map.of("message", "Insufficient earned balance for withdrawal"));
        }

        boolean hasValidPan = request.getPanNumber() != null
                && request.getPanNumber().trim().toUpperCase().matches("^[A-Z]{5}[0-9]{4}[A-Z]$");
        BigDecimal tdsPct = hasValidPan ? new BigDecimal("1.00") : new BigDecimal("20.00");
        BigDecimal grossInr = BigDecimal.valueOf(request.getCoinsToRedeem()).setScale(2, RoundingMode.HALF_UP);
        BigDecimal tdsAmount = grossInr.multiply(tdsPct).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
        BigDecimal netInr = grossInr.subtract(tdsAmount);

        PayoutRequest payout = payoutRequestRepository.save(PayoutRequest.builder()
                .listener(user)
                .coinsRedeemed(request.getCoinsToRedeem())
                .grossAmountInr(grossInr)
                .tdsPercentage(tdsPct)
                .tdsAmountInr(tdsAmount)
                .netAmountInr(netInr)
                .payoutMethod("UPI")
                .upiId(request.getUpiId().trim())
                .panNumber(hasValidPan ? request.getPanNumber().trim().toUpperCase() : null)
                .status("REQUESTED")
                .build());

        return ResponseEntity.ok(Map.of(
                "payoutId", payout.getId(),
                "status", payout.getStatus(),
                "grossAmountInr", payout.getGrossAmountInr(),
                "tdsPercentage", payout.getTdsPercentage(),
                "tdsAmountInr", payout.getTdsAmountInr(),
                "netAmountInr", payout.getNetAmountInr()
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
