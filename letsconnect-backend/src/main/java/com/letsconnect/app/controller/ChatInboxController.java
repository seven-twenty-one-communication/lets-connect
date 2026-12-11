package com.letsconnect.app.controller;

import com.letsconnect.app.model.entity.ChatMessage;
import com.letsconnect.app.model.entity.User;
import com.letsconnect.app.repository.ChatMessageRepository;
import com.letsconnect.app.repository.UserBlockRepository;
import com.letsconnect.app.repository.UserRepository;
import com.letsconnect.app.service.AuthenticatedUser;
import com.letsconnect.app.service.PrivacyService;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/chats")
@RequiredArgsConstructor
public class ChatInboxController {
    private final ChatMessageRepository chatMessageRepository;
    private final UserRepository userRepository;
    private final UserBlockRepository userBlockRepository;
    private final AuthenticatedUser authenticatedUser;
    private final PrivacyService privacyService;

    @GetMapping
    @Transactional(readOnly = true)
    public ResponseEntity<List<Map<String, Object>>> getConversations(
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size
    ) {
        UUID userId = authenticatedUser.currentUserId();
        int fetchSize = Math.max(100, (page + 1) * size * 10);
        List<ChatMessage> recent = chatMessageRepository.findRecentByUser(userId, PageRequest.of(0, fetchSize));

        Map<UUID, ChatMessage> lastByPeer = new LinkedHashMap<>();
        for (ChatMessage message : recent) {
            UUID peerId = message.getSender().getId().equals(userId)
                    ? message.getRecipient().getId()
                    : message.getSender().getId();
            if (!lastByPeer.containsKey(peerId)) {
                lastByPeer.put(peerId, message);
            }
        }

        List<Map<String, Object>> rows = new ArrayList<>();
        for (Map.Entry<UUID, ChatMessage> entry : lastByPeer.entrySet()) {
            UUID peerId = entry.getKey();
            if (userBlockRepository.existsBlockBetween(userId, peerId)) {
                continue;
            }
            User peer = userRepository.findById(peerId).orElse(null);
            if (peer == null || !privacyService.canViewProfile(peer, userId)) {
                continue;
            }
            ChatMessage lastMessage = entry.getValue();
            boolean canViewPhoto = privacyService.canViewPhoto(peer, userId);
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("peerUserId", peer.getId());
            row.put("nickname", peer.getNickname());
            row.put("avatarUrl", canViewPhoto ? peer.getAvatarUrl() : null);
            row.put("photoHidden", !canViewPhoto);
            row.put("lastMessage", lastMessage.getMessageText());
            row.put("lastMessageTime", lastMessage.getCreatedAt());
            row.put("unreadCount", chatMessageRepository.countUnreadFromPeer(userId, peer.getId()));
            rows.add(row);
        }

        int start = Math.min(page * size, rows.size());
        int end = Math.min(start + size, rows.size());
        return ResponseEntity.ok(rows.subList(start, end));
    }

    @PostMapping("/{peerUserId}/read")
    @Transactional
    public ResponseEntity<?> markAsRead(@PathVariable UUID peerUserId) {
        UUID userId = authenticatedUser.currentUserId();
        if (userBlockRepository.existsBlockBetween(userId, peerUserId)) {
            return ResponseEntity.status(403).body(Map.of("message", "Messaging is not allowed"));
        }
        int updated = chatMessageRepository.markConversationAsRead(userId, peerUserId, ZonedDateTime.now());
        return ResponseEntity.ok(Map.of("status", "OK", "updated", updated));
    }
}
