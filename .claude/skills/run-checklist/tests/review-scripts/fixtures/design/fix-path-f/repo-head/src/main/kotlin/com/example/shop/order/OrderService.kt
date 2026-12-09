package com.example.shop.order

import com.example.shop.catalog.Product
import com.example.shop.catalog.ProductRepository
import com.example.shop.coupon.Coupon
import com.example.shop.coupon.CouponRepository
import com.example.shop.invoice.InvoiceIssuer
import com.example.shop.orderpayment.OrderPaymentService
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
    private val orderPaymentService: OrderPaymentService,
    private val orderRepository: OrderRepository,
    private val invoiceIssuer: InvoiceIssuer,
    private val shipmentScheduler: ShipmentScheduler,
    private val clock: Clock,
) {

    fun placeOrder(draft: OrderDraft): Order {
        val order = createOrder(draft)

        val payment = orderPaymentService.pay(order.id, order.calculateTotal(), draft.paymentInstruments)
        orderRepository.save(order)
        invoiceIssuer.issueInvoice(order, payment)
        shipmentScheduler.scheduleShipment(order.id, draft.shippingAddress)

        return order
    }

    private fun createOrder(draft: OrderDraft): Order {
        val lines = createOrderLines(draft.lines)
        val appliedCoupon = getValidCoupon(draft.couponCode)

        return Order(UUID.randomUUID().toString(), draft.customerId, lines, appliedCoupon, Instant.now(clock))
    }

    private fun createOrderLines(lineDrafts: List<OrderDraft.LineDraft>): List<OrderLine> {
        val productIds = lineDrafts.map(OrderDraft.LineDraft::productId)
        val productsByIdMap = productRepository.findAllById(productIds).associateBy(Product::id)

        val lines = mutableListOf<OrderLine>()
        for (lineDraft in lineDrafts) {
            val product = productsByIdMap[lineDraft.productId]
                ?: throw OrderRejectedException(OrderRejectedException.ErrorType.UNKNOWN_PRODUCT, lineDraft.productId)
            lines.add(OrderLine(product.id, product.name, product.price, lineDraft.quantity))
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
