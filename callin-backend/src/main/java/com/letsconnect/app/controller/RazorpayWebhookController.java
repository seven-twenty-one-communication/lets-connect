package com.letsconnect.app.controller;

import com.letsconnect.app.service.PaymentProvider;
import com.letsconnect.app.service.PaymentService;
import lombok.RequiredArgsConstructor;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.util.Map;

@RestController
@RequestMapping({"/api/payments/webhooks", "/api/v1/payments/webhooks", "/api/webhooks/payments"})
@RequiredArgsConstructor
public class RazorpayWebhookController {
    private final PaymentProvider paymentProvider;
    private final PaymentService paymentService;

    @PostMapping(value = {"", "/razorpay"}, consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<?> receive(
            @RequestHeader("x-razorpay-event-id") String eventId,
            @RequestHeader("x-razorpay-signature") String signature,
            HttpServletRequest request
    ) {
        if (eventId.isBlank() || eventId.length() > 100) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid payment webhook"));
        }
        final byte[] rawBody;
        try {
            rawBody = request.getInputStream().readNBytes(1_048_577);
        } catch (IOException exception) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid payment webhook"));
        }
        if (rawBody.length > 1_048_576) {
            return ResponseEntity.badRequest().body(Map.of("message", "Payment webhook is too large"));
        }
        String payload = new String(rawBody, java.nio.charset.StandardCharsets.UTF_8);
        if (!paymentProvider.verifyWebhookSignature(payload, signature)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Invalid payment webhook signature"));
        }
        paymentService.processWebhook(eventId, payload);
        return ResponseEntity.ok(Map.of("status", "ACCEPTED"));
    }
}
