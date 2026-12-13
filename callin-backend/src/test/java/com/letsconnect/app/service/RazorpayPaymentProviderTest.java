package com.letsconnect.app.service;

import org.junit.jupiter.api.Test;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.util.HexFormat;

import static org.junit.jupiter.api.Assertions.*;

class RazorpayPaymentProviderTest {
    private static final String KEY_SECRET = "test_key_secret";
    private static final String WEBHOOK_SECRET = "test_webhook_secret";

    private final RazorpayPaymentProvider provider =
            new RazorpayPaymentProvider("test_key_id", KEY_SECRET, WEBHOOK_SECRET);

    @Test
    void verifiesCheckoutSignatureAndRejectsChangedFields() throws Exception {
        String signature = hmac(KEY_SECRET, "order_123|payment_456");

        assertTrue(provider.verifyCheckoutSignature("order_123", "payment_456", signature));
        assertFalse(provider.verifyCheckoutSignature("order_123", "payment_789", signature));
        assertFalse(provider.verifyCheckoutSignature("order_123", "payment_456", "not-hex"));
    }

    @Test
    void verifiesWebhookSignatureOverExactRawBody() throws Exception {
        String rawBody = "{ \"event\":\"payment.captured\" }\n";
        String signature = hmac(WEBHOOK_SECRET, rawBody);

        assertTrue(provider.verifyWebhookSignature(rawBody, signature));
        assertFalse(provider.verifyWebhookSignature(rawBody.trim(), signature));
    }

    private String hmac(String secret, String message) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        return HexFormat.of().formatHex(mac.doFinal(message.getBytes(StandardCharsets.UTF_8)));
    }
}
