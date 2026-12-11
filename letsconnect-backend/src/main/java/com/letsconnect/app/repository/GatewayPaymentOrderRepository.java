package com.letsconnect.app.repository;

import com.letsconnect.app.model.entity.GatewayPaymentOrder;
import com.letsconnect.app.model.enums.GatewayPaymentStatus;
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

public interface GatewayPaymentOrderRepository extends JpaRepository<GatewayPaymentOrder, UUID> {
    Optional<GatewayPaymentOrder> findByUserIdAndIdempotencyKey(UUID userId, String idempotencyKey);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT payment FROM GatewayPaymentOrder payment WHERE payment.providerOrderId = :providerOrderId")
    Optional<GatewayPaymentOrder> findByProviderOrderIdForUpdate(@Param("providerOrderId") String providerOrderId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT payment FROM GatewayPaymentOrder payment WHERE payment.providerPaymentId = :providerPaymentId")
    Optional<GatewayPaymentOrder> findByProviderPaymentIdForUpdate(
            @Param("providerPaymentId") String providerPaymentId
    );

    @Query("""
            SELECT payment FROM GatewayPaymentOrder payment
            WHERE payment.status = :status
              AND (payment.nextReconciliationAt IS NULL OR payment.nextReconciliationAt <= :now)
            ORDER BY payment.createdAt ASC
            """)
    List<GatewayPaymentOrder> findDueForReconciliation(
            @Param("status") GatewayPaymentStatus status,
            @Param("now") ZonedDateTime now,
            Pageable pageable
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT payment FROM GatewayPaymentOrder payment WHERE payment.id = :id")
    Optional<GatewayPaymentOrder> findByIdForUpdate(@Param("id") UUID id);
}
