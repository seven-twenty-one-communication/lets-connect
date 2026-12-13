package com.letsconnect.app.service;

import com.letsconnect.app.model.entity.CoinTransaction;
import com.letsconnect.app.model.entity.User;
import com.letsconnect.app.model.entity.Wallet;
import com.letsconnect.app.model.enums.TransactionType;
import com.letsconnect.app.repository.CoinTransactionRepository;
import com.letsconnect.app.repository.WalletRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class WalletService {

    private final WalletRepository walletRepository;
    private final CoinTransactionRepository coinTransactionRepository;

    @Transactional(readOnly = true)
    public Long getBalance(UUID userId) {
        return walletRepository.findByUserId(userId)
                .map(Wallet::getCoinBalance)
                .orElse(0L);
    }

    @Transactional
    public Wallet getOrCreateWallet(User user) {
        return walletRepository.findByUserId(user.getId())
                .orElseGet(() -> walletRepository.save(
                        Wallet.builder()
                                .user(user)
                                .coinBalance(0L)
                                .earnedCoinsBalance(0L)
                                .build()
                ));
    }

    @Transactional
    public boolean debitCoins(UUID userId, long coinsToDeduct, TransactionType type, String refId, String description) {
        if (coinsToDeduct <= 0) {
            throw new IllegalArgumentException("Coin amount must be positive");
        }
        Wallet wallet = walletRepository.findByUserIdWithLock(userId)
                .orElseThrow(() -> new IllegalArgumentException("Wallet not found for user: " + userId));

        if (wallet.getCoinBalance() < coinsToDeduct) {
            log.warn("User {} has insufficient coins: has {}, needs {}", userId, wallet.getCoinBalance(), coinsToDeduct);
            return false;
        }

        wallet.setCoinBalance(wallet.getCoinBalance() - coinsToDeduct);
        walletRepository.save(wallet);

        coinTransactionRepository.save(
                CoinTransaction.builder()
                        .wallet(wallet)
                        .user(wallet.getUser())
                        .amount(-coinsToDeduct)
                        .balanceAfter(wallet.getCoinBalance())
                        .transactionType(type)
                        .referenceId(refId)
                        .description(description)
                        .build()
        );

        return true;
    }

    @Transactional
    public void creditCoins(UUID userId, long coinsToCredit, TransactionType type, String refId, String description) {
        if (coinsToCredit <= 0) {
            throw new IllegalArgumentException("Coin amount must be positive");
        }
        Wallet wallet = walletRepository.findByUserIdWithLock(userId)
                .orElseThrow(() -> new IllegalArgumentException("Wallet not found for user: " + userId));

        wallet.setCoinBalance(wallet.getCoinBalance() + coinsToCredit);
        walletRepository.save(wallet);

        coinTransactionRepository.save(
                CoinTransaction.builder()
                        .wallet(wallet)
                        .user(wallet.getUser())
                        .amount(coinsToCredit)
                        .balanceAfter(wallet.getCoinBalance())
                        .transactionType(type)
                        .referenceId(refId)
                        .description(description)
                        .build()
        );
    }

    @Transactional
    public void creditListenerEarnings(UUID listenerUserId, long earnedCoins, String refId, String description) {
        if (earnedCoins < 0) {
            throw new IllegalArgumentException("Earned coin amount must be positive");
        }
        if (earnedCoins == 0) {
            return;
        }
        Wallet wallet = walletRepository.findByUserIdWithLock(listenerUserId)
                .orElseThrow(() -> new IllegalArgumentException("Wallet not found for listener: " + listenerUserId));

        wallet.setEarnedCoinsBalance(wallet.getEarnedCoinsBalance() + earnedCoins);
        walletRepository.save(wallet);

        coinTransactionRepository.save(
                CoinTransaction.builder()
                        .wallet(wallet)
                        .user(wallet.getUser())
                        .amount(earnedCoins)
                        .balanceAfter(wallet.getEarnedCoinsBalance())
                        .transactionType(TransactionType.CALL_CREDIT_EARNING)
                        .referenceId(refId)
                        .description(description)
                        .build()
        );
    }

    @Transactional
    public boolean debitEarnedCoinsForPayout(UUID listenerUserId, long coinsToRedeem, String refId, String description) {
        if (coinsToRedeem <= 0) {
            throw new IllegalArgumentException("Redemption amount must be positive");
        }
        Wallet wallet = walletRepository.findByUserIdWithLock(listenerUserId)
                .orElseThrow(() -> new IllegalArgumentException("Wallet not found for listener: " + listenerUserId));

        if (wallet.getEarnedCoinsBalance() < coinsToRedeem) {
            return false;
        }

        wallet.setEarnedCoinsBalance(wallet.getEarnedCoinsBalance() - coinsToRedeem);
        walletRepository.save(wallet);

        coinTransactionRepository.save(
                CoinTransaction.builder()
                        .wallet(wallet)
                        .user(wallet.getUser())
                        .amount(-coinsToRedeem)
                        .balanceAfter(wallet.getEarnedCoinsBalance())
                        .transactionType(TransactionType.PAYOUT_WITHDRAWAL)
                        .referenceId(refId)
                        .description(description)
                        .build()
        );
        return true;
    }

    @Transactional(readOnly = true)
    public long getEarnedBalance(UUID userId) {
        return walletRepository.findByUserId(userId).map(Wallet::getEarnedCoinsBalance).orElse(0L);
    }

    @Transactional(readOnly = true)
    public long getReservedEarnedBalance(UUID userId) {
        return walletRepository.findByUserId(userId).map(Wallet::getReservedEarnedCoinsBalance).orElse(0L);
    }

    @Transactional(readOnly = true)
    public long getAvailableEarnedBalance(UUID userId) {
        Wallet wallet = walletRepository.findByUserId(userId).orElse(null);
        if (wallet == null) {
            return 0L;
        }
        return Math.max(0L, wallet.getEarnedCoinsBalance() - wallet.getReservedEarnedCoinsBalance());
    }

    @Transactional
    public boolean reserveEarnedCoins(UUID userId, long coinsToReserve) {
        if (coinsToReserve <= 0) {
            throw new IllegalArgumentException("Reservation amount must be positive");
        }
        Wallet wallet = walletRepository.findByUserIdWithLock(userId)
                .orElseThrow(() -> new IllegalArgumentException("Wallet not found for listener: " + userId));
        long available = wallet.getEarnedCoinsBalance() - wallet.getReservedEarnedCoinsBalance();
        if (available < coinsToReserve) {
            return false;
        }
        wallet.setReservedEarnedCoinsBalance(wallet.getReservedEarnedCoinsBalance() + coinsToReserve);
        walletRepository.save(wallet);
        return true;
    }

    @Transactional
    public void releaseReservedEarnedCoins(UUID userId, long coinsToRelease) {
        if (coinsToRelease <= 0) {
            return;
        }
        Wallet wallet = walletRepository.findByUserIdWithLock(userId)
                .orElseThrow(() -> new IllegalArgumentException("Wallet not found for listener: " + userId));
        long nextReserved = Math.max(0L, wallet.getReservedEarnedCoinsBalance() - coinsToRelease);
        wallet.setReservedEarnedCoinsBalance(nextReserved);
        walletRepository.save(wallet);
    }

    @Transactional
    public boolean settleReservedEarnedCoinsForPayout(
            UUID listenerUserId,
            long coinsToRedeem,
            String refId,
            String description
    ) {
        if (coinsToRedeem <= 0) {
            throw new IllegalArgumentException("Redemption amount must be positive");
        }
        Wallet wallet = walletRepository.findByUserIdWithLock(listenerUserId)
                .orElseThrow(() -> new IllegalArgumentException("Wallet not found for listener: " + listenerUserId));
        if (wallet.getReservedEarnedCoinsBalance() < coinsToRedeem || wallet.getEarnedCoinsBalance() < coinsToRedeem) {
            return false;
        }

        wallet.setReservedEarnedCoinsBalance(wallet.getReservedEarnedCoinsBalance() - coinsToRedeem);
        wallet.setEarnedCoinsBalance(wallet.getEarnedCoinsBalance() - coinsToRedeem);
        walletRepository.save(wallet);

        coinTransactionRepository.save(
                CoinTransaction.builder()
                        .wallet(wallet)
                        .user(wallet.getUser())
                        .amount(-coinsToRedeem)
                        .balanceAfter(wallet.getEarnedCoinsBalance())
                        .transactionType(TransactionType.PAYOUT_WITHDRAWAL)
                        .referenceId(refId)
                        .description(description)
                        .build()
        );
        return true;
    }
}
