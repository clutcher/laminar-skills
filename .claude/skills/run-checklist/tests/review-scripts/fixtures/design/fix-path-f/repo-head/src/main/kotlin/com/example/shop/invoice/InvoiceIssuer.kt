package com.example.shop.invoice

import com.example.shop.order.Order
import com.example.shop.order.OrderLine
import com.example.shop.orderpayment.model.OrderPayment
import org.springframework.stereotype.Service
import java.time.Clock
import java.time.Instant

@Service
class InvoiceIssuer(
    private val invoiceRepository: InvoiceRepository,
    private val clock: Clock,
) {

    fun issueInvoice(order: Order, payment: OrderPayment): Invoice {
        val lines = order.lines.map(::createInvoiceLine)
        val invoice = Invoice(
            orderId = order.id,
            customerId = order.customerId,
            lines = lines,
            discount = order.calculateDiscount(),
            total = order.calculateTotal(),
            payments = createInvoicePayments(payment),
            issuedAt = Instant.now(clock),
        )

        return invoiceRepository.save(invoice)
    }

    private fun createInvoiceLine(orderLine: OrderLine): InvoiceLine =
        InvoiceLine(orderLine.productName, orderLine.quantity, orderLine.unitPrice, orderLine.calculateLineTotal())

    private fun createInvoicePayments(payment: OrderPayment): List<InvoicePayment> {
        val cardPayment = InvoicePayment.Card(payment.cardPayment.paymentId, payment.cardPayment.amount)
        val giftCardPayment = payment.giftCardPayment ?: return listOf(cardPayment)

        return listOf(InvoicePayment.GiftCard(giftCardPayment.amount), cardPayment)
    }
}
