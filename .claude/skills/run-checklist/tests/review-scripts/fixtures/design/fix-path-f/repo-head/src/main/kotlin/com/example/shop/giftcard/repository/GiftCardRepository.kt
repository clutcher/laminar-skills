package com.example.shop.giftcard.repository

import com.example.shop.giftcard.model.GiftCard

interface GiftCardRepository {

    fun findByCode(code: String): GiftCard?

    fun save(giftCard: GiftCard): GiftCard
}
