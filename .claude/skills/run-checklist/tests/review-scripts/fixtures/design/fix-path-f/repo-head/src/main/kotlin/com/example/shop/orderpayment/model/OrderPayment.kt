package com.example.shop.orderpayment.model

import com.example.shop.giftcard.model.GiftCardPayment
import com.example.shop.payment.CardPaymentReceipt

data class OrderPayment(
    val giftCardPayment: GiftCardPayment?,
    val cardPayment: CardPaymentReceipt,
)
