package com.example.shop.order

import com.example.shop.catalog.Product
import com.example.shop.catalog.ProductRepository
import com.example.shop.coupon.Coupon
import com.example.shop.coupon.CouponRepository
import com.example.shop.invoice.Invoice
import com.example.shop.invoice.InvoiceIssuer
import com.example.shop.invoice.InvoiceRepository
import com.example.shop.money.Money
import com.example.shop.payment.CardCharge
import com.example.shop.payment.CardPaymentReceipt
import com.example.shop.payment.PaymentClient
import com.example.shop.shipping.Shipment
import com.example.shop.shipping.ShipmentRepository
import com.example.shop.shipping.ShipmentScheduler
import com.example.shop.shipping.ShippingAddress
import io.mockk.every
import io.mockk.mockk
import org.junit.jupiter.api.Test
import java.time.Clock
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneOffset
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertTrue

class OrderServiceTest {

    private val today = LocalDate.of(2026, 3, 10)
    private val clock = Clock.fixed(Instant.parse("2026-03-10T09:00:00Z"), ZoneOffset.UTC)
    private val teapot = Product("teapot", "Cast iron teapot", Money(4_000))
    private val tenPercentOffCoupon = Coupon("SPRING10", 10, today.plusDays(5))
    private val expiredCoupon = Coupon("WINTER20", 20, today.minusDays(1))
    private val address = ShippingAddress("Ada Example", "1 Market Street", "Springfield", "12345", "US")

    private val orderRepository = InMemoryOrderRepository()
    private val invoiceRepository = InMemoryInvoiceRepository()
    private val paymentClient = mockk<PaymentClient>()
    private val orderService = OrderService(
        productRepository = InMemoryProductRepository(listOf(teapot)),
        couponRepository = InMemoryCouponRepository(listOf(tenPercentOffCoupon, expiredCoupon)),
        paymentClient = paymentClient,
        orderRepository = orderRepository,
        invoiceIssuer = InvoiceIssuer(invoiceRepository, clock),
        shipmentScheduler = ShipmentScheduler(InMemoryShipmentRepository(), clock),
        clock = clock,
    )

    @Test
    fun `placeOrder charges the discounted total and issues an invoice with the card payment`() {
        val discountedTotal = Money(7_200)
        every { paymentClient.chargeCard(match { charge -> charge.amount == discountedTotal }) } answers {
            CardPaymentReceipt("payment-1", firstArg<CardCharge>().amount)
        }

        val order = orderService.placeOrder(createDraft(tenPercentOffCoupon.code))

        assertEquals(discountedTotal, order.calculateTotal())
        assertEquals(listOf(order), orderRepository.savedOrders)
        val invoice = invoiceRepository.savedInvoices.single()
        assertEquals(discountedTotal, invoice.total)
        assertEquals("payment-1", invoice.cardPaymentId)
    }

    @Test
    fun `placeOrder rejects an expired coupon before it charges the card`() {
        val exception = assertFailsWith<OrderRejectedException> {
            orderService.placeOrder(createDraft(expiredCoupon.code))
        }

        assertEquals(OrderRejectedException.ErrorType.EXPIRED_COUPON, exception.errorType)
        assertTrue(orderRepository.savedOrders.isEmpty())
    }

    private fun createDraft(couponCode: String): OrderDraft =
        OrderDraft("customer-1", listOf(OrderDraft.Item(teapot.id, 2)), couponCode, "card-token-1", address)

    private class InMemoryProductRepository(private val products: List<Product>) : ProductRepository {
        override fun findAllById(ids: Collection<String>): List<Product> = products.filter { product -> product.id in ids }
    }

    private class InMemoryCouponRepository(private val coupons: List<Coupon>) : CouponRepository {
        override fun findByCode(code: String): Coupon? = coupons.find { coupon -> coupon.code == code }
    }

    private class InMemoryOrderRepository : OrderRepository {
        val savedOrders = mutableListOf<Order>()

        override fun save(order: Order): Order {
            savedOrders.add(order)
            return order
        }
    }

    private class InMemoryInvoiceRepository : InvoiceRepository {
        val savedInvoices = mutableListOf<Invoice>()

        override fun save(invoice: Invoice): Invoice {
            savedInvoices.add(invoice)
            return invoice
        }
    }

    private class InMemoryShipmentRepository : ShipmentRepository {
        override fun save(shipment: Shipment): Shipment = shipment
    }
}
