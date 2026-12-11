package com.letsconnect.app.repository;

import com.letsconnect.app.model.entity.PayoutRequest;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface PayoutRequestRepository extends JpaRepository<PayoutRequest, UUID> {
    List<PayoutRequest> findByListenerIdOrderByCreatedAtDesc(UUID listenerId);

    Optional<PayoutRequest> findByListenerIdAndIdempotencyKey(UUID listenerId, String idempotencyKey);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT payout FROM PayoutRequest payout WHERE payout.id = :payoutId")
    Optional<PayoutRequest> findByIdForUpdate(@Param("payoutId") UUID payoutId);
}
