package com.example.wallet.controller;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.example.wallet.dto.OperationType;
import com.example.wallet.dto.WalletBalanceResponse;
import com.example.wallet.dto.WalletOperationRequest;
import com.example.wallet.service.WalletService;

import java.math.BigDecimal;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
public class WalletController {

    private final WalletService walletService;

    public WalletController(WalletService walletService) {
        this.walletService = walletService;
    }

    @PostMapping("/wallet")
    public ResponseEntity<Void> operateOnWallet(@Valid @RequestBody WalletOperationRequest request) {
    	BigDecimal amount = request.getAmount();
        System.out.println("request.getOperationType():"+ request.getOperationType());
        System.out.println("request.getWalletId():"+ request.getWalletId());
        if (request.getOperationType() == OperationType.DEPOSIT) {   
            System.out.println("WalletId:"+ request.getWalletId());
            walletService.deposit(request.getWalletId(), amount);
        } else if (request.getOperationType() == OperationType.WITHDRAW) {
        	
            walletService.withdraw(request.getWalletId(), amount);
        } else {
            // This shouldn't happen with an enum, but added defensively
            return ResponseEntity.badRequest().build();
        }

        // No body needed, just indicate success
        return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
    }

    @GetMapping("/wallets/{walletId}")
    public ResponseEntity<WalletBalanceResponse> getWalletBalance(@PathVariable("walletId") UUID walletId) {

        BigDecimal balance = walletService.getBalance(walletId);
        WalletBalanceResponse response = new WalletBalanceResponse(walletId, balance);

        return ResponseEntity.ok(response);
    }
}