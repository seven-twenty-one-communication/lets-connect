package com.letsconnect.app.service;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.http.HttpClient;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.util.HexFormat;
import java.util.Map;
import java.util.Optional;

public class RazorpayPaymentProvider implements PaymentProvider {
    private final RestClient restClient;
    private final String keyId;
    private final String keySecret;
    private final String webhookSecret;

    public RazorpayPaymentProvider(String keyId, String keySecret, String webhookSecret) {
        if (keyId == null || keyId.isBlank() || keySecret == null || keySecret.isBlank()
                || webhookSecret == null || webhookSecret.isBlank()) {
            throw new IllegalStateException("Razorpay key ID, key secret, and webhook secret are required");
        }
        this.keyId = keyId;
        this.keySecret = keySecret;
        this.webhookSecret = webhookSecret;
        JdkClientHttpRequestFactory requestFactory = new JdkClientHttpRequestFactory(
                HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build()
        );
        requestFactory.setReadTimeout(Duration.ofSeconds(8));
        this.restClient = RestClient.builder()
                .baseUrl("https://api.razorpay.com/v1")
                .requestFactory(requestFactory)
                .defaultHeaders(headers -> headers.setBasicAuth(keyId, keySecret))
                .build();
    }

    @Override
    public ProviderOrder createOrder(long amountMinor, String currency, String receipt) {
        try {
            JsonNode response = restClient.post()
                    .uri("/orders")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("amount", amountMinor, "currency", currency, "receipt", receipt))
                    .retrieve()
                    .body(JsonNode.class);
            if (response == null || response.path("id").isMissingNode()) {
                throw unavailable();
            }
            return new ProviderOrder(response.path("id").asText(), response.path("amount").asLong(),
                    response.path("currency").asText(), response.path("status").asText());
        } catch (RestClientException exception) {
            throw unavailable();
        }
    }

    @Override
    public boolean verifyCheckoutSignature(String orderId, String paymentId, String signature) {
        if (orderId == null || paymentId == null || signature == null) {
            return false;
        }
        return matchesHmac(keySecret, orderId + "|" + paymentId, signature);
    }

    @Override
    public boolean verifyWebhookSignature(String rawBody, String signature) {
        return rawBody != null && signature != null && matchesHmac(webhookSecret, rawBody, signature);
    }

    @Override
    public ProviderPayment fetchPayment(String paymentId, String expectedOrderId, long expectedAmountMinor) {
        try {
            JsonNode response = restClient.get().uri("/payments/{paymentId}", paymentId)
                    .retrieve().body(JsonNode.class);
            if (response == null) {
                throw unavailable();
            }
            return readPayment(response, expectedOrderId);
        } catch (RestClientException exception) {
            throw unavailable();
        }
    }

    @Override
    public Optional<ProviderPayment> findCapturedPayment(String orderId) {
        try {
            JsonNode response = restClient.get().uri("/orders/{orderId}/payments", orderId)
                    .retrieve().body(JsonNode.class);
            if (response == null || !response.path("items").isArray()) {
                return Optional.empty();
            }
            for (JsonNode payment : response.path("items")) {
                if ("captured".equals(payment.path("status").asText())) {
                    return Optional.of(readPayment(payment, orderId));
                }
            }
            return Optional.empty();
        } catch (RestClientException exception) {
            throw unavailable();
        }
    }

    @Override
    public boolean isLiveProvider() {
        return true;
    }

    @Override
    public String checkoutKeyId() {
        return keyId;
    }

    public String getKeyId() {
        return keyId;
    }

    private ProviderPayment readPayment(JsonNode payment, String expectedOrderId) {
        return new ProviderPayment(
                payment.path("id").asText(),
                payment.path("order_id").asText(""),
                payment.path("amount").asLong(),
                payment.path("currency").asText(),
                payment.path("status").asText()
        );
    }

    private boolean matchesHmac(String secret, String message, String signature) {
        try {
            byte[] expected = hmac(secret, message);
            byte[] supplied = HexFormat.of().parseHex(signature);
            return MessageDigest.isEqual(expected, supplied);
        } catch (IllegalArgumentException exception) {
            return false;
        }
    }

    private byte[] hmac(String secret, String message) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return mac.doFinal(message.getBytes(StandardCharsets.UTF_8));
        } catch (java.security.GeneralSecurityException exception) {
            throw new IllegalStateException("Unable to validate payment signature", exception);
        }
    }

    private ResponseStatusException unavailable() {
        return new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Payment provider is unavailable");
    }
}
