package com.letsconnect.app.controller;

import com.letsconnect.app.dto.CallInitiateRequest;
import com.letsconnect.app.model.entity.CallSession;
import com.letsconnect.app.model.entity.ListenerProfile;
import com.letsconnect.app.model.entity.User;
import com.letsconnect.app.model.enums.CallStatus;
import com.letsconnect.app.model.enums.DisconnectReason;
import com.letsconnect.app.model.enums.UserStatus;
import com.letsconnect.app.repository.CallSessionRepository;
import com.letsconnect.app.repository.CategoryRepository;
import com.letsconnect.app.repository.ListenerProfileRepository;
import com.letsconnect.app.repository.UserBlockRepository;
import com.letsconnect.app.repository.UserRepository;
import com.letsconnect.app.service.AgoraAccessToken2Service;
import com.letsconnect.app.service.AuthenticatedUser;
import com.letsconnect.app.service.CallBillingProcessor;
import com.letsconnect.app.service.CallSignalingService;
import com.letsconnect.app.service.WalletService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class CallControllerTest {

    private UserRepository userRepository;
    private ListenerProfileRepository listenerProfileRepository;
    private UserBlockRepository userBlockRepository;
    private CategoryRepository categoryRepository;
    private CallSessionRepository callSessionRepository;
    private AgoraAccessToken2Service agoraTokenService;
    private CallSignalingService signalingService;
    private CallBillingProcessor billingProcessor;
    private WalletService walletService;
    private AuthenticatedUser authenticatedUser;
    private CallController controller;

    @BeforeEach
    void setUp() {
        userRepository = mock(UserRepository.class);
        listenerProfileRepository = mock(ListenerProfileRepository.class);
        userBlockRepository = mock(UserBlockRepository.class);
        categoryRepository = mock(CategoryRepository.class);
        callSessionRepository = mock(CallSessionRepository.class);
        agoraTokenService = mock(AgoraAccessToken2Service.class);
        signalingService = mock(CallSignalingService.class);
        walletService = mock(WalletService.class);
        authenticatedUser = mock(AuthenticatedUser.class);
        billingProcessor = new CallBillingProcessor(
                callSessionRepository,
                listenerProfileRepository,
                walletService,
                signalingService
        );
        controller = new CallController(
                userRepository,
                listenerProfileRepository,
                userBlockRepository,
                categoryRepository,
                callSessionRepository,
                agoraTokenService,
                signalingService,
                billingProcessor,
                walletService,
                authenticatedUser
        );
    }

    @Test
    void selfCallIsRejected() {
        UUID userId = UUID.randomUUID();
        User caller = User.builder().id(userId).status(UserStatus.ACTIVE).build();
        when(userRepository.findById(userId)).thenReturn(Optional.of(caller));

        CallInitiateRequest request = new CallInitiateRequest();
        request.setCallerId(userId);
        request.setListenerId(userId);

        var response = controller.initiateCall(request);
        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
    }

    @Test
    void callerWithExistingActiveCallCannotStartAnotherCall() {
        UUID callerId = UUID.randomUUID();
        UUID listenerId = UUID.randomUUID();
        User caller = User.builder().id(callerId).status(UserStatus.ACTIVE).build();
        when(userRepository.findById(callerId)).thenReturn(Optional.of(caller));
        when(callSessionRepository.existsActiveCallForUser(eq(callerId), any())).thenReturn(true);

        CallInitiateRequest request = new CallInitiateRequest();
        request.setCallerId(callerId);
        request.setListenerId(listenerId);

        var response = controller.initiateCall(request);
        assertEquals(HttpStatus.CONFLICT, response.getStatusCode());
    }

    @Test
    void cancelingRingingCallMarksItAsMissedAndFreesListener() {
        UUID callId = UUID.randomUUID();
        UUID callerId = UUID.randomUUID();
        UUID listenerId = UUID.randomUUID();
        User caller = User.builder().id(callerId).status(UserStatus.ACTIVE).build();
        User listener = User.builder().id(listenerId).status(UserStatus.ACTIVE).build();
        ListenerProfile profile = ListenerProfile.builder()
                .user(listener)
                .isOnCall(true)
                .totalCallsCompleted(3)
                .build();
        CallSession session = CallSession.builder()
                .id(callId)
                .caller(caller)
                .listener(listener)
                .status(CallStatus.RINGING)
                .ratePerMinuteCoins(20)
                .build();

        when(callSessionRepository.findByIdForUpdate(callId)).thenReturn(Optional.of(session));
        when(listenerProfileRepository.findByUserId(listenerId)).thenReturn(Optional.of(profile));

        var response = controller.endCall(callId, DisconnectReason.CALLER_HANGUP);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals(CallStatus.MISSED, session.getStatus());
        assertEquals(0, session.getDurationSeconds());
        assertFalse(profile.getIsOnCall());
        assertEquals(3, profile.getTotalCallsCompleted());
        verify(signalingService).sendCallEnded(callId, DisconnectReason.CALLER_HANGUP.name(), 0);
    }

    @Test
    void ringingTimeoutMarksCallAsMissedAndReleasesBusyListener() {
        UUID callId = UUID.randomUUID();
        UUID callerId = UUID.randomUUID();
        UUID listenerId = UUID.randomUUID();
        User caller = User.builder().id(callerId).status(UserStatus.ACTIVE).build();
        User listener = User.builder().id(listenerId).status(UserStatus.ACTIVE).build();
        ListenerProfile profile = ListenerProfile.builder()
                .user(listener)
                .isOnCall(true)
                .build();
        CallSession session = CallSession.builder()
                .id(callId)
                .caller(caller)
                .listener(listener)
                .status(CallStatus.RINGING)
                .ratePerMinuteCoins(20)
                .build();

        when(callSessionRepository.findByIdForUpdate(callId)).thenReturn(Optional.of(session));
        when(listenerProfileRepository.findByUserId(listenerId)).thenReturn(Optional.of(profile));

        billingProcessor.timeoutRingingCall(callId);

        assertEquals(CallStatus.MISSED, session.getStatus());
        assertEquals(DisconnectReason.NETWORK_TIMEOUT, session.getDisconnectReason());
        assertFalse(profile.getIsOnCall());
        verify(signalingService).sendCallEnded(callId, DisconnectReason.NETWORK_TIMEOUT.name(), 0);
    }

    @Test
    void sandboxConnectIsBlockedWhenMockVoiceDisabled() {
        UUID callId = UUID.randomUUID();
        var response = controller.sandboxConnectCall(callId);
        assertEquals(HttpStatus.FORBIDDEN, response.getStatusCode());
    }

    @Test
    void sandboxConnectConnectsAndBillsFirstMinuteInMockMode() {
        org.springframework.test.util.ReflectionTestUtils.setField(controller, "mockVoice", true);
        org.springframework.test.util.ReflectionTestUtils.setField(controller, "autoAcceptCalls", true);

        UUID callId = UUID.randomUUID();
        UUID callerId = UUID.randomUUID();
        UUID listenerId = UUID.randomUUID();
        User caller = User.builder().id(callerId).status(UserStatus.ACTIVE).build();
        User listener = User.builder().id(listenerId).status(UserStatus.ACTIVE).build();
        ListenerProfile profile = ListenerProfile.builder().user(listener).isOnCall(true).build();
        CallSession session = CallSession.builder()
                .id(callId)
                .channelName("call_test_sandbox")
                .caller(caller)
                .listener(listener)
                .status(CallStatus.RINGING)
                .ratePerMinuteCoins(15)
                .totalCoinsCharged(0L)
                .listenerCoinsEarned(0L)
                .platformCommissionCoins(0L)
                .build();

        when(callSessionRepository.findByIdForUpdate(callId)).thenReturn(Optional.of(session));
        when(listenerProfileRepository.findByUserId(listenerId)).thenReturn(Optional.of(profile));
        when(walletService.debitCoins(eq(callerId), eq(15L), any(), any(), any())).thenReturn(true);
        when(walletService.getBalance(callerId)).thenReturn(35L);
        when(agoraTokenService.buildToken("call_test_sandbox", 0)).thenReturn("MOCK_AGORA_123");
        when(agoraTokenService.getAppId()).thenReturn("sandbox-mock-agora-app");

        var response = controller.sandboxConnectCall(callId);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals(CallStatus.CONNECTED, session.getStatus());
        assertEquals(15L, session.getTotalCoinsCharged());
        verify(signalingService).sendCallAccepted(callId, "MOCK_AGORA_123", "call_test_sandbox");
    }
}
