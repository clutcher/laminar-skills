package com.example.shop.order

import jakarta.validation.Valid
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotEmpty
import jakarta.validation.constraints.Positive
import jakarta.validation.constraints.Size

data class PlaceOrderRequest(
    @field:NotBlank val customerId: String,
    @field:NotEmpty @field:Valid val items: List<LineRequest>,
    @field:Size(min = 1, max = 32) val couponCode: String?,
    @field:NotBlank val cardToken: String,
    @field:Valid val shippingAddress: Address,
    @field:Size(min = 1, max = 32) val giftCardCode: String?,
) {

    data class LineRequest(
        @field:NotBlank val productId: String,
        @field:Positive val quantity: Int,
    )

    data class Address(
        @field:NotBlank val recipientName: String,
        @field:NotBlank val street: String,
        @field:NotBlank val city: String,
        @field:NotBlank val postalCode: String,
        @field:Size(min = 2, max = 2) val countryCode: String,
    )
}
