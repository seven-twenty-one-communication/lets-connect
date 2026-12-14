package com.letsconnect.app.service;

import com.letsconnect.app.model.enums.CallStatus;
import com.letsconnect.app.repository.CallSessionRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.ZonedDateTime;

@Slf4j
@Service
@RequiredArgsConstructor
public class CallBillingService {
    private final CallSessionRepository callSessionRepository;
    private final CallBillingProcessor billingProcessor;

    @Value("${call.ringing-timeout-seconds:35}")
    private long ringingTimeoutSeconds = 35L;

    @Scheduled(fixedRate = 10000)
    public void processActiveCallsBilling() {
        for (var call : callSessionRepository.findByStatus(CallStatus.CONNECTED)) {
            try {
                billingProcessor.processCall(call.getId());
            } catch (Exception e) {
                log.error("Failed to bill call session: {}", call.getId(), e);
            }
        }
    }

    @Scheduled(fixedRate = 10000)
    public void timeoutStaleRingingCalls() {
        ZonedDateTime cutoff = ZonedDateTime.now().minusSeconds(Math.max(10L, ringingTimeoutSeconds));
        for (var call : callSessionRepository.findByStatusAndRingingAtBefore(CallStatus.RINGING, cutoff)) {
            try {
                billingProcessor.timeoutRingingCall(call.getId());
            } catch (Exception e) {
                log.error("Failed to timeout stale ringing call session: {}", call.getId(), e);
            }
        }
    }
}
