package com.letsconnect.app.config;

import com.letsconnect.app.service.MockPaymentProvider;
import com.letsconnect.app.service.PaymentProvider;
import com.letsconnect.app.service.RazorpayPaymentProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;

@Configuration
public class PaymentProviderConfiguration {
    @Bean
    @Profile({"local", "dev", "test"})
    @ConditionalOnProperty(name = "payment.provider", havingValue = "mock")
    PaymentProvider mockPaymentProvider() {
        return new MockPaymentProvider();
    }

    @Bean
    @Profile({"staging", "prod", "production"})
    @ConditionalOnProperty(name = "payment.provider", havingValue = "razorpay")
    PaymentProvider razorpayPaymentProvider(
            @Value("${razorpay.key-id:}") String keyId,
            @Value("${razorpay.key-secret:}") String keySecret,
            @Value("${razorpay.webhook-secret:}") String webhookSecret
    ) {
        return new RazorpayPaymentProvider(keyId, keySecret, webhookSecret);
    }

    @Bean
    @Profile("!local & !dev & !test & !staging & !prod & !production")
    PaymentProvider unavailablePaymentProvider() {
        return new PaymentProvider() {
            @Override
            public ProviderOrder createOrder(long amountMinor, String currency, String receipt) {
                throw new org.springframework.web.server.ResponseStatusException(
                        org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE, "Payment provider is not configured");
            }

            @Override
            public boolean verifyCheckoutSignature(String orderId, String paymentId, String signature) {
                return false;
            }

            @Override
            public boolean verifyWebhookSignature(String rawBody, String signature) {
                return false;
            }

            @Override
            public ProviderPayment fetchPayment(String paymentId, String expectedOrderId, long expectedAmountMinor) {
                throw new org.springframework.web.server.ResponseStatusException(
                        org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE, "Payment provider is not configured");
            }

            @Override
            public java.util.Optional<ProviderPayment> findCapturedPayment(String orderId) {
                return java.util.Optional.empty();
            }

            @Override
            public String checkoutKeyId() {
                return "";
            }
        };
    }
}
