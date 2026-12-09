package com.example.shop.coupon

import com.example.shop.money.Money
import java.time.LocalDate

data class Coupon(
    val code: String,
    val percentOff: Int,
    val validUntil: LocalDate,
) {

    init {
        require(percentOff in 1..100) { "A coupon takes 1 to 100 percent off, got $percentOff" }
    }

    fun isValidOn(date: LocalDate): Boolean = !date.isAfter(validUntil)

    fun calculateDiscount(subtotal: Money): Money = subtotal.calculatePercent(percentOff)
}
