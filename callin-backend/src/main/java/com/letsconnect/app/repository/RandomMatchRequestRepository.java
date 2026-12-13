package com.letsconnect.app.repository;

import com.letsconnect.app.model.entity.RandomMatchRequest;
import com.letsconnect.app.model.enums.RandomMatchRequestStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.ZonedDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface RandomMatchRequestRepository extends JpaRepository<RandomMatchRequest, UUID> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT request FROM RandomMatchRequest request
            WHERE request.user.id = :userId
              AND request.status IN :statuses
            ORDER BY request.createdAt DESC
            """)
    List<RandomMatchRequest> findActiveByUserIdForUpdate(
            @Param("userId") UUID userId,
            @Param("statuses") List<RandomMatchRequestStatus> statuses
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT request FROM RandomMatchRequest request WHERE request.id = :requestId")
    Optional<RandomMatchRequest> findByIdForUpdate(@Param("requestId") UUID requestId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT request FROM RandomMatchRequest request
            WHERE request.status = :status
              AND request.user.id <> :userId
              AND request.expiresAt > :now
            ORDER BY request.createdAt ASC
            """)
    List<RandomMatchRequest> findWaitingCandidatesForUpdate(
            @Param("status") RandomMatchRequestStatus status,
            @Param("userId") UUID userId,
            @Param("now") ZonedDateTime now,
            Pageable pageable
    );

    List<RandomMatchRequest> findByMatchedSessionId(UUID matchedSessionId);
}
