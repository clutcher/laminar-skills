package com.example.shop.order

import com.example.shop.shipping.ShippingAddress
import jakarta.validation.Valid
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotEmpty
import jakarta.validation.constraints.Positive
import jakarta.validation.constraints.Size

data class PlaceOrderRequest(
    @field:NotBlank val customerId: String,
    @field:NotEmpty @field:Valid val items: List<Item>,
    @field:Size(min = 1, max = 32) val couponCode: String?,
    @field:NotBlank val cardToken: String,
    @field:Valid val shippingAddress: Address,
) {

    fun createOrderDraft(): OrderDraft =
        OrderDraft(customerId, items.map(Item::createDraftItem), couponCode, cardToken, shippingAddress.createShippingAddress())

    data class Item(
        @field:NotBlank val productId: String,
        @field:Positive val quantity: Int,
    ) {

        fun createDraftItem(): OrderDraft.Item = OrderDraft.Item(productId, quantity)
    }

    data class Address(
        @field:NotBlank val recipientName: String,
        @field:NotBlank val street: String,
        @field:NotBlank val city: String,
        @field:NotBlank val postalCode: String,
        @field:Size(min = 2, max = 2) val countryCode: String,
    ) {

        fun createShippingAddress(): ShippingAddress = ShippingAddress(recipientName, street, city, postalCode, countryCode)
    }
}
