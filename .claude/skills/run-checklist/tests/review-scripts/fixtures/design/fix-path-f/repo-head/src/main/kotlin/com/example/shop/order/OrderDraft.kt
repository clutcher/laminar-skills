package com.example.shop.order

import com.example.shop.orderpayment.model.PaymentInstruments
import com.example.shop.shipping.ShippingAddress

data class OrderDraft(
    val customerId: String,
    val lines: List<LineDraft>,
    val couponCode: String?,
    val paymentInstruments: PaymentInstruments,
    val shippingAddress: ShippingAddress,
) {

    data class LineDraft(
        val productId: String,
        val quantity: Int,
    )
}
