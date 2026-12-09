package com.example.shop.invoice

import com.example.shop.money.Money
import java.time.Instant

data class Invoice(
    val orderId: String,
    val customerId: String,
    val lines: List<InvoiceLine>,
    val discount: Money,
    val total: Money,
    val cardPaymentId: String,
    val issuedAt: Instant,
)

data class InvoiceLine(
    val description: String,
    val quantity: Int,
    val unitPrice: Money,
    val lineTotal: Money,
)
