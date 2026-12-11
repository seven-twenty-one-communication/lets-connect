package com.letsconnect.app.controller;

import com.letsconnect.app.model.entity.ChatMessage;
import com.letsconnect.app.model.entity.User;
import com.letsconnect.app.repository.ChatMessageRepository;
import com.letsconnect.app.repository.UserBlockRepository;
import com.letsconnect.app.repository.UserRepository;
import com.letsconnect.app.service.AuthenticatedUser;
import com.letsconnect.app.service.ChatRateLimiter;
import com.letsconnect.app.service.PrivacyService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.HashMap;
import java.time.ZonedDateTime;

@RestController
@RequestMapping("/api/chat")
@RequiredArgsConstructor
public class ChatController {

    private final ChatMessageRepository chatMessageRepository;
    private final UserRepository userRepository;
    private final UserBlockRepository userBlockRepository;
    private final SimpMessagingTemplate messagingTemplate;
    private final AuthenticatedUser authenticatedUser;
    private final PrivacyService privacyService;
    private final ChatRateLimiter chatRateLimiter;

    @GetMapping("/messages")
    public ResponseEntity<List<Map<String, Object>>> getConversation(
            @RequestParam UUID userA,
            @RequestParam UUID userB,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "50") @Min(1) @Max(100) int size
    ) {
        authenticatedUser.requireParticipant(userA, userB);
        if (userBlockRepository.existsBlockBetween(userA, userB)) {
            return ResponseEntity.status(403).build();
        }
        List<Map<String, Object>> messages = new ArrayList<>(chatMessageRepository
                .findConversationBetween(userA, userB, PageRequest.of(page, size)).stream()
                .map(this::messageResponse)
                .toList());
        Collections.reverse(messages);
        return ResponseEntity.ok(messages);
    }

    @PostMapping("/send")
    public ResponseEntity<?> sendMessage(@Valid @RequestBody SendChatMessageRequest request) {
        UUID senderId = authenticatedUser.currentUserId();
        if (!senderId.equals(request.getSenderId())) {
            return ResponseEntity.status(403).body(Map.of("message", "The authenticated user cannot act for another user"));
        }
        chatRateLimiter.check(senderId);
        User sender = userRepository.findById(senderId)
                .orElseThrow(() -> new IllegalArgumentException("Sender not found"));
        User recipient = userRepository.findById(request.getRecipientId())
                .orElseThrow(() -> new IllegalArgumentException("Recipient not found"));
        if (userBlockRepository.existsBlockBetween(sender.getId(), recipient.getId())) {
            return ResponseEntity.status(403).body(Map.of("message", "Messaging is not allowed"));
        }
        if (!privacyService.canSendMessage(sender, recipient)) {
            return ResponseEntity.status(403).body(Map.of("message", "Recipient has restricted message permissions"));
        }

        ChatMessage message = ChatMessage.builder()
                .sender(sender)
                .recipient(recipient)
                .messageText(request.getMessageText())
                .isRead(false)
                .deliveredAt(ZonedDateTime.now())
                .build();

        chatMessageRepository.save(message);
        boolean canViewPhoto = privacyService.canViewPhoto(sender, recipient.getId());

        // Real-time dispatch via WebSocket
        Map<String, Object> wsPayload = new HashMap<>();
        wsPayload.put("type", "NEW_CHAT_MESSAGE");
        wsPayload.put("messageId", message.getId());
        wsPayload.put("senderId", sender.getId());
        wsPayload.put("senderNickname", sender.getNickname());
        wsPayload.put("senderAvatar", canViewPhoto ? sender.getAvatarUrl() : null);
        wsPayload.put("photoHidden", !canViewPhoto);
        wsPayload.put("messageText", message.getMessageText());
        wsPayload.put("timestamp", System.currentTimeMillis());
        messagingTemplate.convertAndSend("/topic/chat/" + recipient.getId(), wsPayload);

        return ResponseEntity.ok(messageResponse(message));
    }

    private Map<String, Object> messageResponse(ChatMessage message) {
        Map<String, Object> response = new HashMap<>();
        response.put("id", message.getId());
        response.put("senderId", message.getSender().getId());
        response.put("recipientId", message.getRecipient().getId());
        response.put("messageText", message.getMessageText());
        response.put("isRead", message.getIsRead());
        response.put("deliveredAt", message.getDeliveredAt());
        response.put("readAt", message.getReadAt());
        response.put("createdAt", message.getCreatedAt());
        return response;
    }

    @Data
    public static class SendChatMessageRequest {
        @NotNull
        private UUID senderId;
        @NotNull
        private UUID recipientId;
        @NotBlank
        @Size(max = 2000)
        private String messageText;
    }
}
