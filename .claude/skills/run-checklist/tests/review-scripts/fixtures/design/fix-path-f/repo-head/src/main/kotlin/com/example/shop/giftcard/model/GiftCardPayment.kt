package com.example.shop.giftcard.model

import com.example.shop.money.Money

data class GiftCardPayment(
    val giftCardCode: String,
    val amount: Money,
)
