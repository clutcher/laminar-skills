package com.example.shop.giftcard.model

class UnknownGiftCardException(
    val giftCardCode: String,
) : RuntimeException("Gift card $giftCardCode is unknown")
