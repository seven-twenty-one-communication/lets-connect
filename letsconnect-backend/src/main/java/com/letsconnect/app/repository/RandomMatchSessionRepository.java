package com.letsconnect.app.repository;

import com.letsconnect.app.model.entity.RandomMatchSession;
import com.letsconnect.app.model.enums.RandomMatchSessionStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface RandomMatchSessionRepository extends JpaRepository<RandomMatchSession, UUID> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT session FROM RandomMatchSession session WHERE session.id = :sessionId")
    Optional<RandomMatchSession> findByIdForUpdate(@Param("sessionId") UUID sessionId);

    @Query("""
            SELECT session FROM RandomMatchSession session
            WHERE (session.userA.id = :userId OR session.userB.id = :userId)
            ORDER BY session.createdAt DESC
            """)
    List<RandomMatchSession> findHistoryByUser(@Param("userId") UUID userId, Pageable pageable);

    @Query("""
            SELECT CASE WHEN COUNT(session) > 0 THEN true ELSE false END
            FROM RandomMatchSession session
            WHERE (session.userA.id = :userId OR session.userB.id = :userId)
              AND session.status = :status
            """)
    boolean existsByUserAndStatus(
            @Param("userId") UUID userId,
            @Param("status") RandomMatchSessionStatus status
    );
}
