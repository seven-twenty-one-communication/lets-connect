package com.letsconnect.app.controller;

import com.letsconnect.app.dto.PaymentOrderResponse;
import com.letsconnect.app.service.AuthenticatedUser;
import com.letsconnect.app.service.PaymentService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.validation.annotation.Validated;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping({"/api/payments", "/api/v1/payments", "/api/v1/wallet"})
@RequiredArgsConstructor
@Validated
public class PaymentController {
    private final PaymentService paymentService;
    private final AuthenticatedUser authenticatedUser;

    @PostMapping("/orders")
    public ResponseEntity<?> createOrder(
            @RequestHeader("Idempotency-Key") @NotBlank @Size(max = 100) String idempotencyKey,
            @Valid @RequestBody CreatePaymentOrderRequest request
    ) {
        PaymentOrderResponse response = paymentService.createOrder(
                authenticatedUser.currentUserId(),
                request.getCoinPackageId(),
                idempotencyKey
        );
        if (response.status() == com.letsconnect.app.model.enums.GatewayPaymentStatus.FAILED) {
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                    .body(Map.of("message", "Payment order could not be created"));
        }
        return ResponseEntity.ok(response);
    }

    @PostMapping("/verify")
    public ResponseEntity<?> verifyCheckout(@Valid @RequestBody VerifyPaymentRequest request) {
        boolean paid = paymentService.verifyCheckout(
                authenticatedUser.currentUserId(),
                request.getOrderId(),
                request.getPaymentId(),
                request.getSignature()
        );
        if (!paid) {
            return ResponseEntity.badRequest().body(Map.of("message", "Payment could not be verified"));
        }
        return ResponseEntity.ok(Map.of("status", "PAID"));
    }

    @Data
    public static class CreatePaymentOrderRequest {
        @NotNull
        @Positive
        private Integer coinPackageId;
    }

    @Data
    public static class VerifyPaymentRequest {
        @NotBlank
        @Size(max = 100)
        private String orderId;
        @NotBlank
        @Size(max = 100)
        private String paymentId;
        @NotBlank
        @Size(max = 128)
        private String signature;
    }
}
