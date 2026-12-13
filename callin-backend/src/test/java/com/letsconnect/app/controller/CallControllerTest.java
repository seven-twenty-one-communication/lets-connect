package com.letsconnect.app.controller;

import com.letsconnect.app.model.entity.CallSession;
import com.letsconnect.app.model.entity.User;
import com.letsconnect.app.model.enums.CallStatus;
import com.letsconnect.app.repository.CallReviewRepository;
import com.letsconnect.app.repository.CallSessionRepository;
import com.letsconnect.app.repository.CategoryRepository;
import com.letsconnect.app.repository.ListenerProfileRepository;
import com.letsconnect.app.repository.UserBlockRepository;
import com.letsconnect.app.repository.UserRepository;
import com.letsconnect.app.dto.VoiceCredentials;
import com.letsconnect.app.service.AuthenticatedUser;
import com.letsconnect.app.service.CallBillingProcessor;
import com.letsconnect.app.service.CallSignalingService;
import com.letsconnect.app.service.PrivacyService;
import com.letsconnect.app.service.VoiceProvider;
import com.letsconnect.app.service.WalletService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.AccessDeniedException;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class CallControllerTest {
    private CallSessionRepository callSessionRepository;
    private CallBillingProcessor billingProcessor;
    private VoiceProvider voiceProvider;
    private CallSignalingService signalingService;
    private AuthenticatedUser authenticatedUser;
    private CallController controller;
    private UUID callId;
    private UUID callerId;
    private UUID listenerId;
    private CallSession callSession;

    @BeforeEach
    void setUp() {
        callSessionRepository = mock(CallSessionRepository.class);
        billingProcessor = mock(CallBillingProcessor.class);
        voiceProvider = mock(VoiceProvider.class);
        signalingService = mock(CallSignalingService.class);
        authenticatedUser = mock(AuthenticatedUser.class);
        controller = new CallController(
                mock(UserRepository.class),
                mock(ListenerProfileRepository.class),
                mock(UserBlockRepository.class),
                mock(CategoryRepository.class),
                callSessionRepository,
                mock(CallReviewRepository.class),
                voiceProvider,
                signalingService,
                billingProcessor,
                mock(WalletService.class),
                authenticatedUser,
                mock(PrivacyService.class)
        );

        callId = UUID.randomUUID();
        callerId = UUID.randomUUID();
        listenerId = UUID.randomUUID();
        User caller = User.builder().phoneNumber("+919876543210").build();
        caller.setId(callerId);
        User listener = User.builder().phoneNumber("+919876543211").build();
        listener.setId(listenerId);
        callSession = CallSession.builder()
                .id(callId)
                .channelName("call_channel")
                .caller(caller)
                .listener(listener)
                .ratePerMinuteCoins(10)
                .status(CallStatus.RINGING)
                .build();
        when(callSessionRepository.findById(callId)).thenReturn(Optional.of(callSession));
    }

    @Test
    void getCallStatusReturnsOnlySessionIdAndStateForParticipant() {
        var response = controller.getCallStatus(callId);

        assertEquals(org.springframework.http.HttpStatus.OK, response.getStatusCode());
        assertEquals(
                java.util.Map.of("callSessionId", callId, "status", CallStatus.RINGING),
                response.getBody()
        );
        verify(authenticatedUser).requireParticipant(callerId, listenerId);
    }

    @Test
    void getCallStatusRequiresParticipantAuthorization() {
        doThrow(new AccessDeniedException("Not a call participant"))
                .when(authenticatedUser)
                .requireParticipant(callerId, listenerId);

        assertThrows(AccessDeniedException.class, () -> controller.getCallStatus(callId));
    }

    @Test
    void confirmCallAudioStartsBillingOnlyAfterCallerConfirmsConnection() {
        callSession.setStatus(CallStatus.ACCEPTED);
        when(callSessionRepository.findByIdForUpdate(callId)).thenReturn(Optional.of(callSession));
        when(billingProcessor.startCall(callId)).thenReturn(true);

        var response = controller.confirmCallAudio(callId);

        assertEquals(org.springframework.http.HttpStatus.OK, response.getStatusCode());
        assertEquals(CallStatus.CONNECTED, callSession.getStatus());
        verify(authenticatedUser).require(callerId);
        verify(billingProcessor).startCall(callId);
    }

    @Test
    void confirmCallAudioRejectsUnacceptedCallsWithoutBilling() {
        when(callSessionRepository.findByIdForUpdate(callId)).thenReturn(Optional.of(callSession));

        var response = controller.confirmCallAudio(callId);

        assertEquals(org.springframework.http.HttpStatus.BAD_REQUEST, response.getStatusCode());
        verify(billingProcessor, org.mockito.Mockito.never()).startCall(callId);
    }

    @Test
    void acceptingCallDoesNotStartBillingBeforeAudioConfirmation() {
        when(callSessionRepository.findByIdForUpdate(callId)).thenReturn(Optional.of(callSession));
        VoiceCredentials credentials = new VoiceCredentials(
                "agora", "app-id", "0", "listener-token", java.time.Instant.now().plusSeconds(3600)
        );
        when(voiceProvider.issueCredentials(callSession.getChannelName(), listenerId)).thenReturn(credentials);

        var response = controller.acceptCall(callId);

        assertEquals(org.springframework.http.HttpStatus.OK, response.getStatusCode());
        assertEquals(CallStatus.ACCEPTED, callSession.getStatus());
        verify(authenticatedUser).require(listenerId);
        verify(billingProcessor, org.mockito.Mockito.never()).startCall(callId);
        verify(signalingService).sendCallAccepted(
                callId,
                credentials,
                callSession.getChannelName()
        );
    }
}
