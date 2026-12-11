package com.letsconnect.app.service;

import java.util.Optional;

public interface PaymentProvider {
    ProviderOrder createOrder(long amountMinor, String currency, String receipt);

    boolean verifyCheckoutSignature(String orderId, String paymentId, String signature);

    boolean verifyWebhookSignature(String rawBody, String signature);

    ProviderPayment fetchPayment(String paymentId, String expectedOrderId, long expectedAmountMinor);

    Optional<ProviderPayment> findCapturedPayment(String orderId);

    String checkoutKeyId();

    default boolean isLiveProvider() {
        return false;
    }

    record ProviderOrder(String id, long amountMinor, String currency, String status) {}

    record ProviderPayment(String id, String orderId, long amountMinor, String currency, String status) {}
}
