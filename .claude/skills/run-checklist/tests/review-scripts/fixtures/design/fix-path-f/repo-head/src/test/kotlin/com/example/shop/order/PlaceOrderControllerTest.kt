package com.example.shop.order

import com.example.shop.catalog.Product
import com.example.shop.catalog.ProductRepository
import com.example.shop.coupon.Coupon
import com.example.shop.coupon.CouponRepository
import com.example.shop.giftcard.model.GiftCard
import com.example.shop.giftcard.repository.GiftCardRepository
import com.example.shop.invoice.Invoice
import com.example.shop.invoice.InvoicePayment
import com.example.shop.invoice.InvoiceRepository
import com.example.shop.money.Money
import com.example.shop.payment.CardCharge
import com.example.shop.payment.CardPaymentReceipt
import com.example.shop.payment.PaymentClient
import com.example.shop.payment.PaymentFailedException
import com.example.shop.shipping.Shipment
import com.example.shop.shipping.ShipmentRepository
import com.fasterxml.jackson.databind.ObjectMapper
import io.mockk.every
import io.mockk.mockk
import org.junit.jupiter.api.Test
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.boot.test.context.TestConfiguration
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Import
import org.springframework.context.annotation.Primary
import org.springframework.http.MediaType
import org.springframework.test.annotation.DirtiesContext
import org.springframework.test.context.TestConstructor
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.ResultActionsDsl
import org.springframework.test.web.servlet.post
import java.time.Clock
import java.time.LocalDate
import kotlin.test.assertEquals
import kotlin.test.assertTrue

@SpringBootTest
@AutoConfigureMockMvc
@TestConstructor(autowireMode = TestConstructor.AutowireMode.ALL)
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_EACH_TEST_METHOD)
@Import(PlaceOrderControllerTest.ShopExitSubstitutesConfiguration::class)
class PlaceOrderControllerTest(
    private val mockMvc: MockMvc,
    private val objectMapper: ObjectMapper,
    private val paymentClient: PaymentClient,
    private val giftCardRepository: InMemoryGiftCardRepositoryWithOutage,
    private val orderRepository: InMemoryOrderRepository,
    private val invoiceRepository: InMemoryInvoiceRepository,
) {

    private val giftCardCode = "GIFT-4821-7730"
    private val teapotOrderRequest = PlaceOrderRequest(
        customerId = "customer-1042",
        items = listOf(PlaceOrderRequest.LineRequest(teapot.id, 2)),
        couponCode = null,
        cardToken = "card-token-5521",
        shippingAddress = PlaceOrderRequest.Address("Ada Example", "1 Market Street", "Springfield", "12345", "US"),
        giftCardCode = null,
    )
    private val cardCharges = mutableListOf<CardCharge>()

    @Test
    fun shouldChargeTheDiscountedTotalToTheCardWhenNoGiftCardIsGiven() {
        // given
        acceptCardCharges()
        val discountedTotal = Money(7_200)

        // when
        val response = placeOrder(teapotOrderRequest.copy(couponCode = TEN_PERCENT_COUPON_CODE))

        // then
        response.andExpect {
            status { isCreated() }
            jsonPath("$.totalInCents") { value(discountedTotal.amountInCents) }
        }
        assertEquals(listOf(discountedTotal), cardCharges.map(CardCharge::amount))
    }

    @Test
    fun shouldChargeOnlyTheRestToTheCardWhenTheGiftCardBalanceIsBelowTheTotal() {
        // given
        acceptCardCharges()
        giftCardRepository.save(GiftCard(giftCardCode, Money(3_000)))
        val restOfTotal = Money(5_000)

        // when
        placeOrder(teapotOrderRequest.copy(giftCardCode = giftCardCode))

        // then
        assertEquals(listOf(restOfTotal), cardCharges.map(CardCharge::amount))
    }

    @Test
    fun shouldLowerTheGiftCardBalanceByThePaidAmountWhenAGiftCardIsGiven() {
        // given
        acceptCardCharges()
        giftCardRepository.save(GiftCard(giftCardCode, Money(10_000)))
        val balanceAfterTotalPaid = Money(2_000)

        // when
        placeOrder(teapotOrderRequest.copy(giftCardCode = giftCardCode))

        // then
        assertEquals(balanceAfterTotalPaid, giftCardRepository.findByCode(giftCardCode)?.balance)
    }

    @Test
    fun shouldChargeZeroToTheCardWhenTheGiftCardBalanceCoversTheTotal() {
        // given
        acceptCardCharges()
        giftCardRepository.save(GiftCard(giftCardCode, Money(10_000)))

        // when
        placeOrder(teapotOrderRequest.copy(giftCardCode = giftCardCode))

        // then
        assertEquals(listOf(Money.ZERO), cardCharges.map(CardCharge::amount))
    }

    @Test
    fun shouldListTheGiftCardAndTheCardPaymentOnTheInvoiceWhenAGiftCardPaysPart() {
        // given
        acceptCardCharges()
        giftCardRepository.save(GiftCard(giftCardCode, Money(3_000)))

        // when
        placeOrder(teapotOrderRequest.copy(giftCardCode = giftCardCode))

        // then
        val invoice = invoiceRepository.savedInvoices.single()
        val expectedPayments = listOf(InvoicePayment.GiftCard(Money(3_000)), InvoicePayment.Card(CARD_PAYMENT_ID, Money(5_000)))
        assertEquals(expectedPayments, invoice.payments)
    }

    @Test
    fun shouldGiveTheGiftCardAmountBackAndPlaceNoOrderWhenTheCardIsDeclined() {
        // given
        failCardCharges(PaymentFailedException.ErrorType.DECLINED)
        val balanceBeforeOrder = Money(3_000)
        giftCardRepository.save(GiftCard(giftCardCode, balanceBeforeOrder))

        // when
        val response = placeOrder(teapotOrderRequest.copy(giftCardCode = giftCardCode))

        // then
        response.andExpect {
            status { isPaymentRequired() }
            jsonPath("$.title") { value("DECLINED") }
        }
        assertEquals(balanceBeforeOrder, giftCardRepository.findByCode(giftCardCode)?.balance)
        assertTrue(orderRepository.savedOrders.isEmpty())
    }

    @Test
    fun shouldAnswerServiceUnavailableAndGiveTheGiftCardAmountBackWhenThePaymentProviderFails() {
        // given
        failCardCharges(PaymentFailedException.ErrorType.PROVIDER_UNAVAILABLE)
        val balanceBeforeOrder = Money(3_000)
        giftCardRepository.save(GiftCard(giftCardCode, balanceBeforeOrder))

        // when
        val response = placeOrder(teapotOrderRequest.copy(giftCardCode = giftCardCode))

        // then
        response.andExpect {
            status { isServiceUnavailable() }
            jsonPath("$.title") { value("PROVIDER_UNAVAILABLE") }
        }
        assertEquals(balanceBeforeOrder, giftCardRepository.findByCode(giftCardCode)?.balance)
    }

    @Test
    fun shouldAnswerTheCardFailureWhenTheGiftCardRefundFails() {
        // given
        every { paymentClient.chargeCard(any()) } answers {
            giftCardRepository.startOutage()
            throw PaymentFailedException(PaymentFailedException.ErrorType.DECLINED, firstArg<CardCharge>().orderId, null)
        }
        giftCardRepository.save(GiftCard(giftCardCode, Money(3_000)))

        // when
        val response = placeOrder(teapotOrderRequest.copy(giftCardCode = giftCardCode))

        // then
        response.andExpect {
            status { isPaymentRequired() }
            jsonPath("$.title") { value("DECLINED") }
        }
        assertTrue(orderRepository.savedOrders.isEmpty())
    }

    @Test
    fun shouldRejectTheOrderWhenTheGiftCardCodeIsUnknown() {
        // given
        acceptCardCharges()
        val unknownGiftCardCode = "GIFT-0000-0000"

        // when
        val response = placeOrder(teapotOrderRequest.copy(giftCardCode = unknownGiftCardCode))

        // then
        response.andExpect {
            status { isUnprocessableEntity() }
            jsonPath("$.title") { value("UNKNOWN_GIFT_CARD") }
            jsonPath("$.detail") { value(unknownGiftCardCode) }
        }
        assertTrue(cardCharges.isEmpty())
        assertTrue(orderRepository.savedOrders.isEmpty())
    }

    @Test
    fun shouldRejectTheOrderWhenTheCouponIsExpired() {
        // given
        acceptCardCharges()

        // when
        val response = placeOrder(teapotOrderRequest.copy(couponCode = EXPIRED_COUPON_CODE))

        // then
        response.andExpect {
            status { isUnprocessableEntity() }
            jsonPath("$.title") { value("EXPIRED_COUPON") }
            jsonPath("$.detail") { value(EXPIRED_COUPON_CODE) }
        }
        assertTrue(cardCharges.isEmpty())
        assertTrue(orderRepository.savedOrders.isEmpty())
    }

    @Test
    fun shouldRejectTheOrderWhenTheCouponIsUnknown() {
        // given
        acceptCardCharges()
        val unknownCouponCode = "SUMMER50"

        // when
        val response = placeOrder(teapotOrderRequest.copy(couponCode = unknownCouponCode))

        // then
        response.andExpect {
            status { isUnprocessableEntity() }
            jsonPath("$.title") { value("UNKNOWN_COUPON") }
            jsonPath("$.detail") { value(unknownCouponCode) }
        }
        assertTrue(cardCharges.isEmpty())
        assertTrue(orderRepository.savedOrders.isEmpty())
    }

    @Test
    fun shouldRejectTheOrderWhenAProductIsUnknown() {
        // given
        acceptCardCharges()
        val unknownProductId = "kettle-copper"
        val unknownProductLine = PlaceOrderRequest.LineRequest(unknownProductId, 1)

        // when
        val response = placeOrder(teapotOrderRequest.copy(items = teapotOrderRequest.items + unknownProductLine))

        // then
        response.andExpect {
            status { isUnprocessableEntity() }
            jsonPath("$.title") { value("UNKNOWN_PRODUCT") }
            jsonPath("$.detail") { value(unknownProductId) }
        }
        assertTrue(cardCharges.isEmpty())
        assertTrue(orderRepository.savedOrders.isEmpty())
    }

    @Test
    fun shouldRejectTheRequestWhenTheGiftCardCodeIsLongerThan32Characters() {
        // given
        acceptCardCharges()
        val giftCardCodeOf33Characters = "G".repeat(33)

        // when
        val response = placeOrder(teapotOrderRequest.copy(giftCardCode = giftCardCodeOf33Characters))

        // then
        response.andExpect {
            status { isBadRequest() }
        }
        assertTrue(cardCharges.isEmpty())
        assertTrue(orderRepository.savedOrders.isEmpty())
    }

    private fun placeOrder(request: PlaceOrderRequest): ResultActionsDsl =
        mockMvc.post("/orders") {
            contentType = MediaType.APPLICATION_JSON
            content = objectMapper.writeValueAsString(request)
        }

    private fun acceptCardCharges() {
        every { paymentClient.chargeCard(capture(cardCharges)) } answers {
            CardPaymentReceipt(CARD_PAYMENT_ID, firstArg<CardCharge>().amount)
        }
    }

    private fun failCardCharges(errorType: PaymentFailedException.ErrorType) {
        every { paymentClient.chargeCard(any()) } answers {
            throw PaymentFailedException(errorType, firstArg<CardCharge>().orderId, null)
        }
    }

    @TestConfiguration
    class ShopExitSubstitutesConfiguration {

        @Bean("productRepository")
        fun createProductRepository(): InMemoryProductRepository = InMemoryProductRepository(listOf(teapot))

        @Bean("couponRepository")
        fun createCouponRepository(clock: Clock): InMemoryCouponRepository {
            val today = LocalDate.now(clock)
            val tenPercentOffCoupon = Coupon(TEN_PERCENT_COUPON_CODE, 10, today.plusDays(30))
            val expiredCoupon = Coupon(EXPIRED_COUPON_CODE, 20, today.minusDays(30))

            return InMemoryCouponRepository(listOf(tenPercentOffCoupon, expiredCoupon))
        }

        @Bean("giftCardRepository")
        fun createGiftCardRepository(): InMemoryGiftCardRepositoryWithOutage = InMemoryGiftCardRepositoryWithOutage()

        @Bean("orderRepository")
        fun createOrderRepository(): InMemoryOrderRepository = InMemoryOrderRepository()

        @Bean("invoiceRepository")
        fun createInvoiceRepository(): InMemoryInvoiceRepository = InMemoryInvoiceRepository()

        @Bean("shipmentRepository")
        fun createShipmentRepository(): DiscardingShipmentRepository = DiscardingShipmentRepository()

        @Bean("paymentClientSubstitute")
        @Primary
        fun createPaymentClientSubstitute(): PaymentClient = mockk()
    }

    class InMemoryProductRepository(private val products: List<Product>) : ProductRepository {

        override fun findAllById(ids: Collection<String>): List<Product> = products.filter { product -> product.id in ids }
    }

    class InMemoryCouponRepository(private val coupons: List<Coupon>) : CouponRepository {

        override fun findByCode(code: String): Coupon? = coupons.find { coupon -> coupon.code == code }
    }

    class InMemoryGiftCardRepositoryWithOutage : GiftCardRepository {

        private val giftCardsByCodeMap = mutableMapOf<String, GiftCard>()
        private var isInOutage = false

        override fun findByCode(code: String): GiftCard? {
            checkStoreIsUp()

            return giftCardsByCodeMap[code]
        }

        override fun save(giftCard: GiftCard): GiftCard {
            checkStoreIsUp()

            giftCardsByCodeMap[giftCard.code] = giftCard
            return giftCard
        }

        fun startOutage() {
            isInOutage = true
        }

        private fun checkStoreIsUp() {
            check(!isInOutage) { "The gift card store is down" }
        }
    }

    class InMemoryOrderRepository : OrderRepository {

        val savedOrders = mutableListOf<Order>()

        override fun save(order: Order): Order {
            savedOrders.add(order)
            return order
        }
    }

    class InMemoryInvoiceRepository : InvoiceRepository {

        val savedInvoices = mutableListOf<Invoice>()

        override fun save(invoice: Invoice): Invoice {
            savedInvoices.add(invoice)
            return invoice
        }
    }

    class DiscardingShipmentRepository : ShipmentRepository {

        override fun save(shipment: Shipment): Shipment = shipment
    }

    companion object {
        private const val TEN_PERCENT_COUPON_CODE = "SPRING10"
        private const val EXPIRED_COUPON_CODE = "WINTER20"
        private const val CARD_PAYMENT_ID = "payment-7781"
        private val teapot = Product("teapot-cast-iron", "Cast iron teapot", Money(4_000))
    }
}
