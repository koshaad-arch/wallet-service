package com.example.wallet.repository;

import com.example.wallet.entity.Wallet;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

public interface WalletRepository extends JpaRepository<Wallet, UUID> {

	 @Modifying
	    @Transactional
	    @Query(value =
	        "INSERT INTO wallets (id, balance, version, created_at, updated_at) " +
	        "VALUES (:id, :amount, 0, :ts, :ts) " +
	        "ON CONFLICT (id) DO UPDATE " +
	        "SET balance = wallets.balance + :amount, updated_at = :ts",
	        nativeQuery = true)
	    int upsertIncrement(@Param("id") UUID id,
	                        @Param("amount") BigDecimal amount,
	                        @Param("ts") LocalDateTime ts);

    @Modifying(clearAutomatically = true)
    @Transactional
    @Query("UPDATE Wallet w SET w.balance = w.balance - :delta, w.updatedAt = :updatedAt " +
           "WHERE w.id = :id AND w.balance >= :delta")
    int decrementBalanceIfSufficient(@Param("id") UUID id,
                                     @Param("delta") BigDecimal delta,
                                     @Param("updatedAt") LocalDateTime updatedAt);
}
