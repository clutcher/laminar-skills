package com.example.shop.invoice

import com.example.shop.money.Money
import java.time.Instant

data class Invoice(
    val orderId: String,
    val customerId: String,
    val lines: List<InvoiceLine>,
    val discount: Money,
    val total: Money,
    val payments: List<InvoicePayment>,
    val issuedAt: Instant,
) {

    init {
        val paidAmount = Money.calculateSum(payments.map(InvoicePayment::amount))
        require(paidAmount == total) {
            "The payments of the invoice of order $orderId add up to ${paidAmount.amountInCents} cents, not to its total of ${total.amountInCents} cents"
        }
    }
}

data class InvoiceLine(
    val description: String,
    val quantity: Int,
    val unitPrice: Money,
    val lineTotal: Money,
)

sealed interface InvoicePayment {

    val amount: Money

    data class GiftCard(
        override val amount: Money,
    ) : InvoicePayment

    data class Card(
        val paymentId: String,
        override val amount: Money,
    ) : InvoicePayment
}
