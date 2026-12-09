package com.example.shop.giftcard.model

import com.example.shop.money.Money

data class GiftCard(
    val code: String,
    val balance: Money,
) {

    fun calculatePayableAmount(amountDue: Money): Money = minOf(balance, amountDue)

    fun withdraw(amount: Money): GiftCard = copy(balance = balance - amount)

    fun deposit(amount: Money): GiftCard = copy(balance = balance + amount)
}
