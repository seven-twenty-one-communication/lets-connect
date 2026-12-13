package com.letsconnect.app.controller;

import com.letsconnect.app.model.entity.ChatMessage;
import com.letsconnect.app.model.entity.User;
import com.letsconnect.app.repository.ChatMessageRepository;
import com.letsconnect.app.repository.UserBlockRepository;
import com.letsconnect.app.repository.UserRepository;
import com.letsconnect.app.service.AuthenticatedUser;
import com.letsconnect.app.service.ChatRateLimiter;
import com.letsconnect.app.service.PrivacyService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.messaging.simp.SimpMessagingTemplate;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ChatControllerTest {
    private ChatMessageRepository chatMessageRepository;
    private UserRepository userRepository;
    private SimpMessagingTemplate messagingTemplate;
    private PrivacyService privacyService;
    private ChatController chatController;
    private UUID senderId;
    private UUID recipientId;

    @BeforeEach
    void setUp() {
        chatMessageRepository = mock(ChatMessageRepository.class);
        userRepository = mock(UserRepository.class);
        messagingTemplate = mock(SimpMessagingTemplate.class);
        privacyService = mock(PrivacyService.class);
        AuthenticatedUser authenticatedUser = mock(AuthenticatedUser.class);
        UserBlockRepository userBlockRepository = mock(UserBlockRepository.class);
        ChatRateLimiter chatRateLimiter = mock(ChatRateLimiter.class);
        chatController = new ChatController(
                chatMessageRepository,
                userRepository,
                userBlockRepository,
                messagingTemplate,
                authenticatedUser,
                privacyService,
                chatRateLimiter
        );
        senderId = UUID.randomUUID();
        recipientId = UUID.randomUUID();
        when(authenticatedUser.currentUserId()).thenReturn(senderId);
        doNothing().when(chatRateLimiter).check(senderId);
        when(userBlockRepository.existsBlockBetween(senderId, recipientId)).thenReturn(false);
    }

    @Test
    void websocketPayloadOmitsSenderAvatarWhenPhotoIsHidden() {
        User sender = User.builder().nickname("Alice").avatarUrl("https://cdn/a.png").build();
        sender.setId(senderId);
        User recipient = User.builder().nickname("Bob").build();
        recipient.setId(recipientId);
        when(userRepository.findById(senderId)).thenReturn(Optional.of(sender));
        when(userRepository.findById(recipientId)).thenReturn(Optional.of(recipient));
        when(privacyService.canSendMessage(sender, recipient)).thenReturn(true);
        when(privacyService.canViewPhoto(sender, recipientId)).thenReturn(false);
        when(chatMessageRepository.save(any(ChatMessage.class))).thenAnswer(invocation -> {
            ChatMessage message = invocation.getArgument(0);
            message.setId(UUID.randomUUID());
            return message;
        });

        ChatController.SendChatMessageRequest request = new ChatController.SendChatMessageRequest();
        request.setSenderId(senderId);
        request.setRecipientId(recipientId);
        request.setMessageText("hello");
        var response = chatController.sendMessage(request);

        assertEquals(org.springframework.http.HttpStatus.OK, response.getStatusCode());
        ArgumentCaptor<java.util.Map<String, Object>> payloadCaptor = ArgumentCaptor.forClass(java.util.Map.class);
        verify(messagingTemplate).convertAndSend(any(String.class), payloadCaptor.capture());
        assertNull(payloadCaptor.getValue().get("senderAvatar"));
        assertEquals(Boolean.TRUE, payloadCaptor.getValue().get("photoHidden"));
    }
}
