package com.example.wallet.service;

import java.math.BigDecimal;
import java.util.UUID;

public interface WalletService {

    BigDecimal getBalance(UUID walletId);

    void deposit(UUID walletId, BigDecimal amount);

    void withdraw(UUID walletId, BigDecimal amount);
}
