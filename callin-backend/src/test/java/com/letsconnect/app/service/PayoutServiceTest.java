package com.letsconnect.app.service;

import com.letsconnect.app.model.entity.PayoutRequest;
import com.letsconnect.app.model.entity.User;
import com.letsconnect.app.repository.PayoutRequestRepository;
import com.letsconnect.app.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class PayoutServiceTest {
    private PayoutRequestRepository payoutRequestRepository;
    private WalletService walletService;
    private PayoutService payoutService;
    private UUID userId;

    @BeforeEach
    void setUp() {
        payoutRequestRepository = mock(PayoutRequestRepository.class);
        walletService = mock(WalletService.class);
        UserRepository userRepository = mock(UserRepository.class);
        payoutService = new PayoutService(payoutRequestRepository, userRepository, walletService);
        userId = UUID.randomUUID();
        User user = User.builder().phoneNumber("+919999999999").nickname("Listener").build();
        user.setId(userId);
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
    }

    @Test
    void requestPayoutReservesBalanceAndPersistsRequest() {
        when(walletService.reserveEarnedCoins(userId, 100L)).thenReturn(true);
        when(payoutRequestRepository.save(any(PayoutRequest.class))).thenAnswer(invocation -> invocation.getArgument(0));

        PayoutRequest payout = payoutService.requestPayout(userId, 100, "test@upi", "ABCDE1234F", "idem-1");

        assertEquals("REQUESTED", payout.getStatus());
        assertEquals(100L, payout.getCoinsRedeemed());
        assertEquals("idem-1", payout.getIdempotencyKey());
        verify(walletService).reserveEarnedCoins(userId, 100L);
    }

    @Test
    void paidTransitionSettlesReservedBalance() {
        PayoutRequest payout = PayoutRequest.builder()
                .id(UUID.randomUUID())
                .listener(User.builder().id(userId).phoneNumber("+911").nickname("n").build())
                .coinsRedeemed(250L)
                .status("PROCESSING")
                .upiId("listener@upi")
                .build();
        when(payoutRequestRepository.findByIdForUpdate(payout.getId())).thenReturn(Optional.of(payout));
        when(walletService.settleReservedEarnedCoinsForPayout(userId, 250L, payout.getId().toString(), "UPI payout paid: listener@upi"))
                .thenReturn(true);
        when(payoutRequestRepository.save(any(PayoutRequest.class))).thenAnswer(invocation -> invocation.getArgument(0));

        PayoutRequest updated = payoutService.transitionStatus(payout.getId(), "PAID", "bank_ref_1", null, null);

        assertEquals("PAID", updated.getStatus());
        assertTrue(updated.getProcessedAt() != null);
    }
}
