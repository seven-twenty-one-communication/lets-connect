package com.letsconnect.app.service;

import com.letsconnect.app.model.entity.CallSession;
import com.letsconnect.app.model.enums.CallStatus;
import com.letsconnect.app.model.enums.DisconnectReason;
import com.letsconnect.app.repository.CallSessionRepository;
import com.letsconnect.app.repository.ListenerProfileRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.ZonedDateTime;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class CallTimeoutService {

    private static final int RINGING_TIMEOUT_SECONDS = 45;

    private final CallSessionRepository callSessionRepository;
    private final ListenerProfileRepository listenerProfileRepository;
    private final CallSignalingService signalingService;

    @Scheduled(fixedRate = 15000)
    @Transactional
    public void expireUnansweredCalls() {
        ZonedDateTime cutoff = ZonedDateTime.now().minusSeconds(RINGING_TIMEOUT_SECONDS);
        List<CallSession> timedOutCalls = callSessionRepository.findByStatusAndInitiatedAtBefore(CallStatus.RINGING, cutoff);

        for (CallSession session : timedOutCalls) {
            session.setStatus(CallStatus.MISSED);
            session.setEndedAt(ZonedDateTime.now());
            session.setDisconnectReason(DisconnectReason.NETWORK_TIMEOUT);
            callSessionRepository.save(session);

            listenerProfileRepository.findByUserId(session.getListener().getId()).ifPresent(profile -> {
                profile.setIsOnCall(false);
                listenerProfileRepository.save(profile);
            });

            signalingService.sendCallEnded(session.getId(), "MISSED", 0);
            log.info("Expired unanswered ringing call {} -> MISSED (0 coins billed)", session.getId());
        }
    }
}
