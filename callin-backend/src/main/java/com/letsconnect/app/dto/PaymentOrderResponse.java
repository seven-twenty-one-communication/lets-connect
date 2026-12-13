package com.letsconnect.app.dto;

import com.letsconnect.app.model.enums.GatewayPaymentStatus;

import java.util.UUID;

public record PaymentOrderResponse(
        UUID paymentId,
        String providerOrderId,
        long amountMinor,
        String currency,
        int coins,
        String checkoutKeyId,
        GatewayPaymentStatus status
) {
}
