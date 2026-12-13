package com.letsconnect.app.service;

import com.letsconnect.app.model.enums.GatewayPaymentStatus;
import com.letsconnect.app.repository.GatewayPaymentOrderRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.ZonedDateTime;

@Slf4j
@Service
@RequiredArgsConstructor
public class PaymentReconciliationService {
    private final GatewayPaymentOrderRepository paymentOrderRepository;
    private final PaymentProvider paymentProvider;
    private final PaymentService paymentService;

    @Value("${payments.reconciliation.max-attempts:12}")
    private int maxAttempts;

    @Value("${payments.reconciliation.interval-minutes:5}")
    private int intervalMinutes;

    @Scheduled(fixedDelayString = "${payments.reconciliation.schedule-ms:300000}")
    public void reconcileCreatedOrders() {
        if (!paymentProvider.isLiveProvider()) {
            return;
        }
        var dueOrders = paymentOrderRepository.findDueForReconciliation(
                GatewayPaymentStatus.CREATED,
                ZonedDateTime.now(),
                PageRequest.of(0, 50)
        );
        for (var order : dueOrders) {
            if (!paymentService.claimReconciliationAttempt(order.getId(), maxAttempts, intervalMinutes)) {
                continue;
            }
            try {
                paymentProvider.findCapturedPayment(order.getProviderOrderId())
                        .ifPresent(paymentService::reconcileCapturedPayment);
            } catch (RuntimeException exception) {
                log.warn("Payment reconciliation request failed for order {}", order.getId());
            }
        }
    }
}
