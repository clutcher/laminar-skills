package com.example.shop.order

import com.example.shop.shipping.ShippingAddress

data class OrderDraft(
    val customerId: String,
    val items: List<Item>,
    val couponCode: String?,
    val cardToken: String,
    val shippingAddress: ShippingAddress,
) {

    data class Item(
        val productId: String,
        val quantity: Int,
    )
}
