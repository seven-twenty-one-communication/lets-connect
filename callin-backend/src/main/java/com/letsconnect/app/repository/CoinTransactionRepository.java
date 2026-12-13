package com.letsconnect.app.repository;

import com.letsconnect.app.model.entity.CoinTransaction;
import com.letsconnect.app.model.enums.TransactionType;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.ZonedDateTime;
import java.util.List;
import java.util.UUID;

@Repository
public interface CoinTransactionRepository extends JpaRepository<CoinTransaction, UUID> {
    List<CoinTransaction> findByUserIdOrderByCreatedAtDescIdDesc(UUID userId, Pageable pageable);
    java.util.Optional<CoinTransaction> findByIdAndUserId(UUID id, UUID userId);

    @Query("""
            SELECT transaction FROM CoinTransaction transaction
            WHERE transaction.user.id = :userId
              AND transaction.transactionType = :transactionType
              AND (:from IS NULL OR transaction.createdAt >= :from)
              AND (:to IS NULL OR transaction.createdAt <= :to)
            ORDER BY transaction.createdAt DESC, transaction.id DESC
            """)
    List<CoinTransaction> findByUserAndTypeBetween(
            @Param("userId") UUID userId,
            @Param("transactionType") TransactionType transactionType,
            @Param("from") ZonedDateTime from,
            @Param("to") ZonedDateTime to,
            Pageable pageable
    );

    @Query("""
            SELECT COALESCE(SUM(transaction.amount), 0)
            FROM CoinTransaction transaction
            WHERE transaction.user.id = :userId
              AND transaction.transactionType = :transactionType
              AND (:from IS NULL OR transaction.createdAt >= :from)
              AND (:to IS NULL OR transaction.createdAt <= :to)
            """)
    long sumAmountByUserAndType(
            @Param("userId") UUID userId,
            @Param("transactionType") TransactionType transactionType,
            @Param("from") ZonedDateTime from,
            @Param("to") ZonedDateTime to
    );
}
