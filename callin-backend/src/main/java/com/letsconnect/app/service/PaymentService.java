package com.letsconnect.app.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.letsconnect.app.dto.PaymentOrderResponse;
import com.letsconnect.app.model.entity.GatewayPaymentEvent;
import com.letsconnect.app.model.entity.GatewayPaymentOrder;
import com.letsconnect.app.model.enums.GatewayPaymentStatus;
import com.letsconnect.app.model.enums.TransactionType;
import com.letsconnect.app.repository.CoinPackageRepository;
import com.letsconnect.app.repository.GatewayPaymentEventRepository;
import com.letsconnect.app.repository.GatewayPaymentOrderRepository;
import com.letsconnect.app.repository.UserRepository;
import io.micrometer.core.instrument.MeterRegistry;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.time.ZonedDateTime;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class PaymentService {
    private final PaymentProvider paymentProvider;
    private final GatewayPaymentOrderRepository paymentOrderRepository;
    private final GatewayPaymentEventRepository paymentEventRepository;
    private final CoinPackageRepository coinPackageRepository;
    private final UserRepository userRepository;
    private final WalletService walletService;
    private final ObjectMapper objectMapper;
    private final MeterRegistry meterRegistry;

    @Transactional
    public PaymentOrderResponse createOrder(UUID userId, int packageId, String idempotencyKey) {
        var existing = paymentOrderRepository.findByUserIdAndIdempotencyKey(userId, idempotencyKey);
        if (existing.isPresent()) {
            return response(existing.get());
        }

        var user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        var coinPackage = coinPackageRepository.findById(packageId)
                .filter(pack -> Boolean.TRUE.equals(pack.getIsActive()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Coin package is unavailable"));
        long amountMinor = coinPackage.getPriceInInr().movePointRight(2).longValueExact();
        int coins = Math.addExact(coinPackage.getCoinAmount(), coinPackage.getBonusCoins());
        if (amountMinor <= 0 || coins <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Coin package is invalid");
        }

        GatewayPaymentOrder order = new GatewayPaymentOrder();
        order.setUser(user);
        order.setCoinPackage(coinPackage);
        order.setIdempotencyKey(idempotencyKey);
        order.setAmountMinor(amountMinor);
        order.setCoinsToCredit(coins);
        order.setStatus(GatewayPaymentStatus.INITIALIZING);
        paymentOrderRepository.saveAndFlush(order);

        try {
            PaymentProvider.ProviderOrder providerOrder = paymentProvider.createOrder(amountMinor, "INR",
                    order.getId().toString());
            if (providerOrder.amountMinor() != amountMinor || !"INR".equals(providerOrder.currency())
                    || !"created".equalsIgnoreCase(providerOrder.status())) {
                order.setStatus(GatewayPaymentStatus.FAILED);
                paymentOrderRepository.save(order);
                meterRegistry.counter("callin.payment.orders", "result", "provider_mismatch").increment();
                return response(order);
            }
            order.setProviderOrderId(providerOrder.id());
            order.setStatus(GatewayPaymentStatus.CREATED);
            meterRegistry.counter("callin.payment.orders", "result", "created").increment();
        } catch (RuntimeException exception) {
            order.setStatus(GatewayPaymentStatus.FAILED);
            meterRegistry.counter("callin.payment.orders", "result", "provider_failure").increment();
            log.warn("Payment order creation failed for local order {}", order.getId());
        }
        return response(paymentOrderRepository.save(order));
    }

    @Transactional
    public boolean verifyCheckout(UUID userId, String orderId, String paymentId, String signature) {
        GatewayPaymentOrder order = paymentOrderRepository.findByProviderOrderIdForUpdate(orderId).orElse(null);
        if (order == null || !order.getUser().getId().equals(userId)) {
            return false;
        }
        if (order.getStatus() == GatewayPaymentStatus.PAID) {
            return true;
        }
        if (order.getStatus() != GatewayPaymentStatus.CREATED
                || !paymentProvider.verifyCheckoutSignature(orderId, paymentId, signature)) {
            return false;
        }

        PaymentProvider.ProviderPayment payment = paymentProvider.fetchPayment(
                paymentId, orderId, order.getAmountMinor()
        );
        if (!isCapturedPaymentValid(order, payment)) {
            return false;
        }
        return creditCapturedOrder(order, payment);
    }

    @Transactional
    public boolean processWebhook(String providerEventId, String rawBody) {
        if (paymentEventRepository.existsByProviderEventId(providerEventId)) {
            meterRegistry.counter("callin.payment.webhooks", "result", "duplicate").increment();
            return true;
        }
        JsonNode event;
        try {
            event = objectMapper.readTree(rawBody);
        } catch (IOException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid payment webhook payload");
        }

        String eventType = event.path("event").asText("");
        JsonNode payment = event.path("payload").path("payment").path("entity");
        JsonNode refund = event.path("payload").path("refund").path("entity");
        String orderId = payment.path("order_id").asText("");
        String paymentId = payment.path("id").asText("");
        if (orderId.isEmpty() && !refund.isMissingNode()) {
            paymentId = refund.path("payment_id").asText("");
        }

        GatewayPaymentEvent recordedEvent = new GatewayPaymentEvent();
        recordedEvent.setProviderEventId(providerEventId);
        recordedEvent.setEventType(eventType);
        recordedEvent.setProviderOrderId(orderId.isEmpty() ? null : orderId);
        recordedEvent.setProviderPaymentId(paymentId.isEmpty() ? null : paymentId);
        paymentEventRepository.saveAndFlush(recordedEvent);

        switch (eventType) {
            case "payment.captured" -> processCapturedEvent(orderId, paymentId, payment);
            case "payment.failed" -> processFailedEvent(orderId, paymentId);
            case "refund.processed" -> processRefundEvent(paymentId, refund);
            default -> meterRegistry.counter("callin.payment.webhooks", "result", "ignored").increment();
        }
        meterRegistry.counter("callin.payment.webhooks", "result", "processed").increment();
        return true;
    }

    @Transactional
    public boolean reconcileCapturedPayment(PaymentProvider.ProviderPayment payment) {
        GatewayPaymentOrder order = paymentOrderRepository.findByProviderOrderIdForUpdate(payment.orderId())
                .orElse(null);
        if (order == null || !isCapturedPaymentValid(order, payment)) {
            return false;
        }
        return creditCapturedOrder(order, payment);
    }

    @Transactional
    public boolean claimReconciliationAttempt(UUID paymentId, int maxAttempts, int intervalMinutes) {
        GatewayPaymentOrder order = paymentOrderRepository.findByIdForUpdate(paymentId).orElse(null);
        if (order == null || order.getStatus() != GatewayPaymentStatus.CREATED
                || (order.getNextReconciliationAt() != null
                && order.getNextReconciliationAt().isAfter(ZonedDateTime.now()))) {
            return false;
        }
        order.setReconciliationAttempts(order.getReconciliationAttempts() + 1);
        order.setNextReconciliationAt(ZonedDateTime.now().plusMinutes(intervalMinutes));
        if (order.getReconciliationAttempts() >= maxAttempts) {
            order.setStatus(GatewayPaymentStatus.RECONCILIATION_REQUIRED);
            meterRegistry.counter("callin.payment.reconciliation", "result", "manual_review").increment();
            log.error("Payment order requires manual reconciliation: {}", order.getId());
        }
        paymentOrderRepository.save(order);
        return order.getStatus() == GatewayPaymentStatus.CREATED;
    }

    private void processCapturedEvent(String orderId, String paymentId, JsonNode payment) {
        if (orderId.isEmpty() || paymentId.isEmpty()
                || !"captured".equalsIgnoreCase(payment.path("status").asText())) {
            meterRegistry.counter("callin.payment.webhooks", "result", "invalid_capture").increment();
            return;
        }
        GatewayPaymentOrder order = paymentOrderRepository.findByProviderOrderIdForUpdate(orderId).orElse(null);
        if (order == null) {
            meterRegistry.counter("callin.payment.webhooks", "result", "unknown_order").increment();
            return;
        }
        PaymentProvider.ProviderPayment captured = new PaymentProvider.ProviderPayment(
                paymentId,
                orderId,
                payment.path("amount").asLong(-1),
                payment.path("currency").asText(""),
                payment.path("status").asText("")
        );
        if (!isCapturedPaymentValid(order, captured)) {
            meterRegistry.counter("callin.payment.webhooks", "result", "invalid_capture").increment();
            log.error("Captured payment failed amount or order validation for local payment {}", order.getId());
            return;
        }
        creditCapturedOrder(order, captured);
    }

    private void processFailedEvent(String orderId, String paymentId) {
        if (orderId.isEmpty()) {
            return;
        }
        GatewayPaymentOrder order = paymentOrderRepository.findByProviderOrderIdForUpdate(orderId).orElse(null);
        if (order != null && order.getStatus() == GatewayPaymentStatus.CREATED) {
            order.setStatus(GatewayPaymentStatus.FAILED);
            if (!paymentId.isEmpty()) {
                order.setProviderPaymentId(paymentId);
            }
            paymentOrderRepository.save(order);
        }
    }

    private void processRefundEvent(String paymentId, JsonNode refund) {
        if (paymentId.isEmpty() || !"processed".equalsIgnoreCase(refund.path("status").asText())) {
            return;
        }
        GatewayPaymentOrder order = paymentOrderRepository.findByProviderPaymentIdForUpdate(paymentId).orElse(null);
        if (order == null || order.getStatus() != GatewayPaymentStatus.PAID) {
            return;
        }
        long refundAmount = refund.path("amount").asLong(-1);
        boolean fullRefund = refundAmount == order.getAmountMinor();
        boolean enoughCoins = walletService.getBalance(order.getUser().getId()) >= order.getCoinsToCredit();
        if (fullRefund && enoughCoins && walletService.debitCoins(
                order.getUser().getId(),
                order.getCoinsToCredit(),
                TransactionType.RAZORPAY_REFUND,
                order.getId().toString(),
                "Full refund of Razorpay payment order " + order.getProviderOrderId()
        )) {
            order.setStatus(GatewayPaymentStatus.REFUNDED);
        } else {
            order.setStatus(GatewayPaymentStatus.REFUND_REVIEW);
            meterRegistry.counter("callin.payment.refunds", "result", "manual_review").increment();
            log.error("Refund requires reconciliation for local payment {}", order.getId());
        }
        paymentOrderRepository.save(order);
    }

    private boolean creditCapturedOrder(
            GatewayPaymentOrder order,
            PaymentProvider.ProviderPayment payment
    ) {
        if (order.getStatus() == GatewayPaymentStatus.PAID) {
            return order.getProviderPaymentId() == null
                    || order.getProviderPaymentId().equals(payment.id());
        }
        if (order.getStatus() == GatewayPaymentStatus.REFUNDED
                || order.getStatus() == GatewayPaymentStatus.REFUND_REVIEW) {
            return false;
        }
        walletService.creditCoins(
                order.getUser().getId(),
                order.getCoinsToCredit(),
                TransactionType.RAZORPAY_PURCHASE,
                order.getId().toString(),
                "Razorpay purchase order " + order.getProviderOrderId()
        );
        order.setProviderPaymentId(payment.id());
        order.setStatus(GatewayPaymentStatus.PAID);
        paymentOrderRepository.save(order);
        meterRegistry.counter("callin.payment.transactions", "result", "captured").increment();
        return true;
    }

    private boolean isCapturedPaymentValid(GatewayPaymentOrder order, PaymentProvider.ProviderPayment payment) {
        return payment != null
                && "captured".equalsIgnoreCase(payment.status())
                && order.getProviderOrderId().equals(payment.orderId())
                && order.getAmountMinor() == payment.amountMinor()
                && "INR".equalsIgnoreCase(payment.currency());
    }

    private PaymentOrderResponse response(GatewayPaymentOrder order) {
        return new PaymentOrderResponse(
                order.getId(),
                order.getProviderOrderId(),
                order.getAmountMinor(),
                "INR",
                order.getCoinsToCredit(),
                paymentProvider.checkoutKeyId(),
                order.getStatus()
        );
    }
}
