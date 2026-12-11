package com.letsconnect.app.service;

import java.util.Optional;

public class MockPaymentProvider implements PaymentProvider {
    @Override
    public ProviderOrder createOrder(long amountMinor, String currency, String receipt) {
        return new ProviderOrder("mock_" + receipt, amountMinor, currency, "created");
    }

    @Override
    public boolean verifyCheckoutSignature(String orderId, String paymentId, String signature) {
        return orderId != null && orderId.startsWith("mock_") && "MOCK".equals(signature);
    }

    @Override
    public boolean verifyWebhookSignature(String rawBody, String signature) {
        return "MOCK".equals(signature);
    }

    @Override
    public ProviderPayment fetchPayment(String paymentId, String expectedOrderId, long expectedAmountMinor) {
        return new ProviderPayment(paymentId, expectedOrderId, expectedAmountMinor, "INR", "captured");
    }

    @Override
    public Optional<ProviderPayment> findCapturedPayment(String orderId) {
        return Optional.empty();
    }

    @Override
    public String checkoutKeyId() {
        return "mock_test_key";
    }
}
