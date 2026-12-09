package com.example.shop.order

import com.example.shop.orderpayment.model.PaymentInstruments
import com.example.shop.shipping.ShippingAddress
import jakarta.validation.Valid
import org.springframework.http.HttpStatus
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController

@RestController
@RequestMapping("/orders")
class PlaceOrderController(
    private val orderService: OrderService,
) {

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    fun placeOrder(@Valid @RequestBody request: PlaceOrderRequest): PlaceOrderResponse {
        val order = orderService.placeOrder(createOrderDraft(request))

        return PlaceOrderResponse(order.id, order.calculateTotal().amountInCents)
    }

    private fun createOrderDraft(request: PlaceOrderRequest): OrderDraft =
        OrderDraft(
            request.customerId,
            request.items.map(::createLineDraft),
            request.couponCode,
            PaymentInstruments(request.cardToken, request.giftCardCode),
            createShippingAddress(request.shippingAddress),
        )

    private fun createLineDraft(line: PlaceOrderRequest.LineRequest): OrderDraft.LineDraft =
        OrderDraft.LineDraft(line.productId, line.quantity)

    private fun createShippingAddress(address: PlaceOrderRequest.Address): ShippingAddress =
        ShippingAddress(address.recipientName, address.street, address.city, address.postalCode, address.countryCode)
}
