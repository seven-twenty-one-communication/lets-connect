package com.letsconnect.app.service;

import com.letsconnect.app.model.entity.PayoutRequest;
import com.letsconnect.app.model.entity.User;
import com.letsconnect.app.repository.PayoutRequestRepository;
import com.letsconnect.app.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.ZonedDateTime;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PayoutService {
    public static final long MIN_WITHDRAW_COINS = 10L;
    public static final long MAX_WITHDRAW_COINS = 100_000L;

    private final PayoutRequestRepository payoutRequestRepository;
    private final UserRepository userRepository;
    private final WalletService walletService;

    @Transactional
    public PayoutRequest requestPayout(
            UUID userId,
            long coinsToRedeem,
            String upiId,
            String panNumber,
            String idempotencyKey
    ) {
        if (coinsToRedeem < MIN_WITHDRAW_COINS || coinsToRedeem > MAX_WITHDRAW_COINS) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid withdrawal amount");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        if (idempotencyKey != null && !idempotencyKey.isBlank()) {
            PayoutRequest existing = payoutRequestRepository.findByListenerIdAndIdempotencyKey(userId, idempotencyKey)
                    .orElse(null);
            if (existing != null) {
                return existing;
            }
        }

        boolean reserved = walletService.reserveEarnedCoins(userId, coinsToRedeem);
        if (!reserved) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Insufficient available earned balance");
        }

        boolean hasValidPan = panNumber != null
                && panNumber.trim().toUpperCase().matches("^[A-Z]{5}[0-9]{4}[A-Z]$");
        BigDecimal tdsPct = hasValidPan ? new BigDecimal("1.00") : new BigDecimal("20.00");
        BigDecimal grossInr = BigDecimal.valueOf(coinsToRedeem).setScale(2, RoundingMode.HALF_UP);
        BigDecimal tdsAmount = grossInr.multiply(tdsPct).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
        BigDecimal netInr = grossInr.subtract(tdsAmount);

        return payoutRequestRepository.save(PayoutRequest.builder()
                .listener(user)
                .coinsRedeemed(coinsToRedeem)
                .grossAmountInr(grossInr)
                .tdsPercentage(tdsPct)
                .tdsAmountInr(tdsAmount)
                .netAmountInr(netInr)
                .payoutMethod("UPI")
                .upiId(upiId.trim())
                .panNumber(hasValidPan ? panNumber.trim().toUpperCase() : null)
                .status("REQUESTED")
                .idempotencyKey(idempotencyKey == null || idempotencyKey.isBlank() ? null : idempotencyKey)
                .build());
    }

    @Transactional
    public PayoutRequest transitionStatus(
            UUID payoutId,
            String nextStatus,
            String payoutReference,
            String rejectionReason,
            String failedReason
    ) {
        PayoutRequest payout = payoutRequestRepository.findByIdForUpdate(payoutId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Payout not found"));
        String current = payout.getStatus() == null ? "" : payout.getStatus().toUpperCase();
        String target = nextStatus == null ? current : nextStatus.toUpperCase();

        if (current.equals(target)) {
            return payout;
        }

        if ("REQUESTED".equals(current) && "PROCESSING".equals(target)) {
            payout.setStatus("PROCESSING");
        } else if (("REQUESTED".equals(current) || "PROCESSING".equals(current)) && "PAID".equals(target)) {
            boolean settled = walletService.settleReservedEarnedCoinsForPayout(
                    payout.getListener().getId(),
                    payout.getCoinsRedeemed(),
                    payout.getId().toString(),
                    "UPI payout paid: " + payout.getUpiId()
            );
            if (!settled) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Unable to settle reserved balance");
            }
            payout.setStatus("PAID");
        } else if (("REQUESTED".equals(current) || "PROCESSING".equals(current)) && "FAILED".equals(target)) {
            walletService.releaseReservedEarnedCoins(payout.getListener().getId(), payout.getCoinsRedeemed());
            payout.setStatus("FAILED");
        } else if (("REQUESTED".equals(current) || "PROCESSING".equals(current)) && "CANCELLED".equals(target)) {
            walletService.releaseReservedEarnedCoins(payout.getListener().getId(), payout.getCoinsRedeemed());
            payout.setStatus("CANCELLED");
        } else {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid payout status transition");
        }

        if (payoutReference != null) {
            payout.setPayoutReference(payoutReference);
        }
        if (rejectionReason != null) {
            payout.setRejectionReason(rejectionReason);
        }
        if (failedReason != null) {
            payout.setFailedReason(failedReason);
        }
        payout.setProcessedAt(ZonedDateTime.now());
        return payoutRequestRepository.save(payout);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> earningSummary(UUID userId) {
        long gross = walletService.getEarnedBalance(userId);
        long reserved = walletService.getReservedEarnedBalance(userId);
        long available = walletService.getAvailableEarnedBalance(userId);
        return Map.of(
                "grossEarningsCoins", gross,
                "platformCommissionCoins", 0L,
                "netEarningsCoins", gross,
                "availableBalanceCoins", available,
                "pendingBalanceCoins", reserved,
                "withdrawnCoins", gross - available - reserved
        );
    }
}
