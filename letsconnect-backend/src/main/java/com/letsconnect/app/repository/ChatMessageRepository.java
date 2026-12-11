package com.letsconnect.app.repository;

import com.letsconnect.app.model.entity.ChatMessage;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.ZonedDateTime;
import java.util.List;
import java.util.UUID;

@Repository
public interface ChatMessageRepository extends JpaRepository<ChatMessage, UUID> {

    @Query("""
        SELECT m FROM ChatMessage m
        WHERE (m.sender.id = :userA AND m.recipient.id = :userB)
           OR (m.sender.id = :userB AND m.recipient.id = :userA)
        ORDER BY m.createdAt DESC, m.id DESC
    """)
    List<ChatMessage> findConversationBetween(
            @Param("userA") UUID userA,
            @Param("userB") UUID userB,
            Pageable pageable
    );

    @Query("""
        SELECT CASE WHEN COUNT(m) > 0 THEN true ELSE false END
        FROM ChatMessage m
        WHERE (m.sender.id = :userA AND m.recipient.id = :userB)
           OR (m.sender.id = :userB AND m.recipient.id = :userA)
    """)
    boolean existsConversationBetween(@Param("userA") UUID userA, @Param("userB") UUID userB);

    @Query("""
        SELECT m FROM ChatMessage m
        WHERE m.sender.id = :userId OR m.recipient.id = :userId
        ORDER BY m.createdAt DESC, m.id DESC
    """)
    List<ChatMessage> findRecentByUser(@Param("userId") UUID userId, Pageable pageable);

    @Query("""
        SELECT COUNT(m) FROM ChatMessage m
        WHERE m.sender.id = :peerUserId
          AND m.recipient.id = :userId
          AND m.isRead = false
    """)
    long countUnreadFromPeer(@Param("userId") UUID userId, @Param("peerUserId") UUID peerUserId);

    @Modifying
    @Query("""
        UPDATE ChatMessage m
        SET m.isRead = true, m.readAt = :readAt
        WHERE m.sender.id = :peerUserId
          AND m.recipient.id = :userId
          AND m.isRead = false
    """)
    int markConversationAsRead(
            @Param("userId") UUID userId,
            @Param("peerUserId") UUID peerUserId,
            @Param("readAt") ZonedDateTime readAt
    );
}
