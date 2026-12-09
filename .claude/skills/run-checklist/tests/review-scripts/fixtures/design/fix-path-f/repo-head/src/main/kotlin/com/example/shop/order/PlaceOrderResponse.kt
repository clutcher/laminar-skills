package com.example.shop.order

data class PlaceOrderResponse(
    val orderId: String,
    val totalInCents: Long,
)
