package com.example.shop.order

import com.example.shop.catalog.Product
import com.example.shop.catalog.ProductRepository
import com.example.shop.coupon.Coupon
import com.example.shop.coupon.CouponRepository
import com.example.shop.invoice.InvoiceIssuer
import com.example.shop.payment.CardCharge
import com.example.shop.payment.PaymentClient
import com.example.shop.shipping.ShipmentScheduler
import org.springframework.stereotype.Service
import java.time.Clock
import java.time.Instant
import java.time.LocalDate
import java.util.UUID

@Service
class OrderService(
    private val productRepository: ProductRepository,
    private val couponRepository: CouponRepository,
    private val paymentClient: PaymentClient,
    private val orderRepository: OrderRepository,
    private val invoiceIssuer: InvoiceIssuer,
    private val shipmentScheduler: ShipmentScheduler,
    private val clock: Clock,
) {

    fun placeOrder(draft: OrderDraft): Order {
        val order = createOrder(draft)

        val receipt = paymentClient.chargeCard(CardCharge(order.id, order.calculateTotal(), draft.cardToken))
        orderRepository.save(order)
        invoiceIssuer.issueInvoice(order, receipt)
        shipmentScheduler.scheduleShipment(order.id, draft.shippingAddress)

        return order
    }

    private fun createOrder(draft: OrderDraft): Order {
        val lines = createOrderLines(draft.items)
        val appliedCoupon = getValidCoupon(draft.couponCode)

        return Order(UUID.randomUUID().toString(), draft.customerId, lines, appliedCoupon, Instant.now(clock))
    }

    private fun createOrderLines(items: List<OrderDraft.Item>): List<OrderLine> {
        val productIds = items.map(OrderDraft.Item::productId)
        val productsByIdMap = productRepository.findAllById(productIds).associateBy(Product::id)

        val lines = mutableListOf<OrderLine>()
        for (item in items) {
            val product = productsByIdMap[item.productId]
                ?: throw OrderRejectedException(OrderRejectedException.ErrorType.UNKNOWN_PRODUCT, item.productId)
            lines.add(OrderLine(product.id, product.name, product.price, item.quantity))
        }
        return lines
    }

    private fun getValidCoupon(couponCode: String?): Coupon? {
        if (couponCode == null) return null

        val coupon = couponRepository.findByCode(couponCode)
            ?: throw OrderRejectedException(OrderRejectedException.ErrorType.UNKNOWN_COUPON, couponCode)
        if (!coupon.isValidOn(LocalDate.now(clock))) {
            throw OrderRejectedException(OrderRejectedException.ErrorType.EXPIRED_COUPON, couponCode)
        }

        return coupon
    }
}
