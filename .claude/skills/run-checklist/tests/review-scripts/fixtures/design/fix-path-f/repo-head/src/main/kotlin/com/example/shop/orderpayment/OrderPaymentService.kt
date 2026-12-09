package com.example.shop.orderpayment

import com.example.shop.giftcard.GiftCardService
import com.example.shop.giftcard.model.GiftCardPayment
import com.example.shop.money.Money
import com.example.shop.orderpayment.model.OrderPayment
import com.example.shop.orderpayment.model.PaymentInstruments
import com.example.shop.payment.CardCharge
import com.example.shop.payment.CardPaymentReceipt
import com.example.shop.payment.PaymentClient
import com.example.shop.payment.PaymentFailedException
import org.slf4j.Logger
import org.slf4j.LoggerFactory
import org.springframework.stereotype.Service

@Service
class OrderPaymentService(
    private val giftCardService: GiftCardService,
    private val paymentClient: PaymentClient,
) {

    private val logger: Logger = LoggerFactory.getLogger(OrderPaymentService::class.java)

    fun pay(orderId: String, total: Money, instruments: PaymentInstruments): OrderPayment {
        val giftCardPayment = instruments.giftCardCode?.let { code -> giftCardService.charge(code, total) }
        val cardAmount = total - (giftCardPayment?.amount ?: Money.ZERO)
        val cardPayment = chargeCardOrRefundGiftCard(CardCharge(orderId, cardAmount, instruments.cardToken), giftCardPayment)
        return OrderPayment(giftCardPayment, cardPayment)
    }

    private fun chargeCardOrRefundGiftCard(charge: CardCharge, giftCardPayment: GiftCardPayment?): CardPaymentReceipt {
        try {
            return paymentClient.chargeCard(charge)
        } catch (cardFailure: PaymentFailedException) {
            giftCardPayment?.let { payment -> refundGiftCardOrRecordLoss(payment, cardFailure) }
            throw cardFailure
        }
    }

    private fun refundGiftCardOrRecordLoss(giftCardPayment: GiftCardPayment, cardFailure: PaymentFailedException) {
        try {
            giftCardService.refund(giftCardPayment)
        } catch (refundFailure: RuntimeException) {
            recordLostRefund(giftCardPayment, cardFailure, refundFailure)
        }
    }

    private fun recordLostRefund(
        giftCardPayment: GiftCardPayment,
        cardFailure: PaymentFailedException,
        refundFailure: RuntimeException,
    ) {
        logger.error(
            "Gift card {} keeps {} cents less after a failed card payment of order {}",
            giftCardPayment.giftCardCode,
            giftCardPayment.amount.amountInCents,
            cardFailure.orderId,
            refundFailure,
        )
        cardFailure.addSuppressed(refundFailure)
    }
}
