package com.example.shop.order

import com.example.shop.coupon.Coupon
import com.example.shop.money.Money
import java.time.Instant

data class Order(
    val id: String,
    val customerId: String,
    val lines: List<OrderLine>,
    val appliedCoupon: Coupon?,
    val placedAt: Instant,
) {

    init {
        require(lines.isNotEmpty()) { "An order has at least 1 line" }
    }

    fun calculateSubtotal(): Money = Money.calculateSum(lines.map(OrderLine::calculateLineTotal))

    fun calculateDiscount(): Money {
        if (appliedCoupon == null) return Money.ZERO

        return appliedCoupon.calculateDiscount(calculateSubtotal())
    }

    fun calculateTotal(): Money = calculateSubtotal() - calculateDiscount()
}

data class OrderLine(
    val productId: String,
    val productName: String,
    val unitPrice: Money,
    val quantity: Int,
) {

    init {
        require(quantity > 0) { "An order line holds at least 1 item, got $quantity" }
    }

    fun calculateLineTotal(): Money = unitPrice * quantity
}
