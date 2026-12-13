package com.letsconnect.app.model.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.ZonedDateTime;
import java.util.UUID;

@Entity
@Table(
        name = "payout_requests",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_payout_request_listener_idempotency",
                        columnNames = {"listener_id", "idempotency_key"}
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PayoutRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "listener_id", nullable = false)
    private User listener;

    @Column(name = "coins_redeemed", nullable = false)
    private Long coinsRedeemed;

    @Column(name = "gross_amount_inr", nullable = false, precision = 10, scale = 2)
    private BigDecimal grossAmountInr;

    @Column(name = "tds_percentage", nullable = false, precision = 5, scale = 2)
    private BigDecimal tdsPercentage;

    @Column(name = "tds_amount_inr", nullable = false, precision = 10, scale = 2)
    private BigDecimal tdsAmountInr;

    @Column(name = "net_amount_inr", nullable = false, precision = 10, scale = 2)
    private BigDecimal netAmountInr;

    @Column(name = "payout_method", nullable = false, length = 30)
    @Builder.Default
    private String payoutMethod = "UPI";

    @Column(name = "upi_id", nullable = false, length = 100)
    private String upiId;

    @Column(name = "pan_number", length = 20)
    private String panNumber;

    @Column(nullable = false, length = 30)
    @Builder.Default
    private String status = "REQUESTED";

    @Column(name = "idempotency_key", length = 100)
    private String idempotencyKey;

    @Column(name = "payout_reference", length = 100)
    private String payoutReference;

    @Column(name = "rejection_reason", columnDefinition = "TEXT")
    private String rejectionReason;

    @Column(name = "failed_reason", columnDefinition = "TEXT")
    private String failedReason;

    @Column(name = "processed_at")
    private ZonedDateTime processedAt;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private ZonedDateTime createdAt;
}
