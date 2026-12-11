package com.letsconnect.app.model.entity;

import com.letsconnect.app.model.enums.GatewayPaymentStatus;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.ZonedDateTime;
import java.util.UUID;

@Entity
@Table(
        name = "gateway_payment_orders",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_gateway_payment_user_idempotency", columnNames = {"user_id", "idempotency_key"}),
                @UniqueConstraint(name = "uk_gateway_payment_provider_order", columnNames = "provider_order_id"),
                @UniqueConstraint(name = "uk_gateway_payment_payment", columnNames = "provider_payment_id")
        }
)
@Getter
@Setter
@NoArgsConstructor
public class GatewayPaymentOrder {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "coin_package_id", nullable = false)
    private CoinPackage coinPackage;

    @Column(name = "idempotency_key", nullable = false, length = 100)
    private String idempotencyKey;

    @Column(name = "provider_order_id", unique = true, length = 100)
    private String providerOrderId;

    @Column(name = "provider_payment_id", unique = true, length = 100)
    private String providerPaymentId;

    @Column(name = "amount_minor", nullable = false)
    private long amountMinor;

    @Column(name = "coins_to_credit", nullable = false)
    private int coinsToCredit;

    @Column(name = "reconciliation_attempts", nullable = false)
    private int reconciliationAttempts;

    @Column(name = "next_reconciliation_at")
    private ZonedDateTime nextReconciliationAt;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private GatewayPaymentStatus status;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private ZonedDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private ZonedDateTime updatedAt;
}
