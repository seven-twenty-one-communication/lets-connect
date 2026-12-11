package com.letsconnect.app.service;

import lombok.extern.slf4j.Slf4j;

import java.util.Optional;

@Slf4j
public class MockPaymentProvider implements PaymentProvider {
    @Override
    public ProviderOrder createOrder(long amountMinor, String currency, String receipt) {
        log.info("DUMMY PROVIDER payment order receipt={}", receipt);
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
        log.info("DUMMY PROVIDER payment fetch paymentId={}", paymentId);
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
