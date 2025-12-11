package com.example.wallet.service;

import com.example.wallet.entity.Wallet;
import com.example.wallet.exception.InsufficientFundsException;
import com.example.wallet.exception.WalletNotFoundException;
import com.example.wallet.repository.WalletRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

@Service
public class WalletServiceImpl implements WalletService {

    private final WalletRepository walletRepository;

    public WalletServiceImpl(WalletRepository walletRepository) {
        this.walletRepository = walletRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public BigDecimal getBalance(UUID walletId) {
        Wallet wallet = walletRepository.findById(walletId)
                .orElseThrow(() -> new WalletNotFoundException("Wallet not found: " + walletId));
        return wallet.getBalance();
    }

    @Override
    @Transactional
    public void deposit(UUID walletId, BigDecimal amount) {
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Deposit amount must be positive");
        }

        // Attempt atomic update first (do NOT load the entity beforehand)
        int updated = walletRepository.upsertIncrement(walletId, amount, LocalDateTime.now());
        System.out.println("increment updated = " + updated);

        if (updated == 0) {
            // wallet probably doesn't exist; try to create it (may race)
            try {
                Wallet wallet = new Wallet(walletId, amount);
                wallet.setCreatedAt(LocalDateTime.now());
                wallet.setUpdatedAt(LocalDateTime.now());
                walletRepository.save(wallet);
                System.out.println("created new wallet");
            } catch (DataIntegrityViolationException dive) {
                // race: someone else created the wallet concurrently; apply increment again
                int retried = walletRepository.upsertIncrement(walletId, amount, LocalDateTime.now());
                System.out.println("retry increment updated = " + retried);
                if (retried == 0) {
                    // Extremely unlikely — throw an exception to bubble up
                    throw new RuntimeException("Failed to apply deposit after concurrent create");
                }
            }
        }
    }

    @Override
    @Transactional
    public void withdraw(UUID walletId, BigDecimal amount) {
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Withdraw amount must be positive");
        }

        int updated = walletRepository.decrementBalanceIfSufficient(walletId, amount, LocalDateTime.now());

        if (updated == 0) {
            // Either wallet missing or insufficient funds. Distinguish:
            boolean exists = walletRepository.existsById(walletId);
            if (!exists) {
                throw new WalletNotFoundException("Wallet not found: " + walletId);
            } else {
                throw new InsufficientFundsException("Insufficient funds in wallet: " + walletId);
            }
        }
    }
}
