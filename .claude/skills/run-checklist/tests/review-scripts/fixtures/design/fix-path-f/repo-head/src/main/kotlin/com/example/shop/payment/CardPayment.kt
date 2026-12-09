package com.example.shop.payment

import com.example.shop.money.Money

data class CardCharge(
    val orderId: String,
    val amount: Money,
    val cardToken: String,
)

data class CardPaymentReceipt(
    val paymentId: String,
    val amount: Money,
)
