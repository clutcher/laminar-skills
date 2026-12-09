package com.example.shop.shipping

import java.time.LocalDate

data class Shipment(
    val orderId: String,
    val address: ShippingAddress,
    val dispatchOn: LocalDate,
)

data class ShippingAddress(
    val recipientName: String,
    val street: String,
    val city: String,
    val postalCode: String,
    val countryCode: String,
)
