package com.example.shop.giftcard

import com.example.shop.giftcard.model.GiftCard
import com.example.shop.giftcard.model.GiftCardPayment
import com.example.shop.giftcard.model.UnknownGiftCardException
import com.example.shop.giftcard.repository.GiftCardRepository
import com.example.shop.money.Money
import org.springframework.stereotype.Service

@Service
class GiftCardService(
    private val giftCardRepository: GiftCardRepository,
) {

    fun charge(giftCardCode: String, amountDue: Money): GiftCardPayment {
        val giftCard = giftCardRepository.findByCode(giftCardCode) ?: throw UnknownGiftCardException(giftCardCode)
        val amount = giftCard.calculatePayableAmount(amountDue)
        giftCardRepository.save(giftCard.withdraw(amount))
        return GiftCardPayment(giftCardCode, amount)
    }

    fun refund(payment: GiftCardPayment): GiftCard {
        val giftCard = checkNotNull(giftCardRepository.findByCode(payment.giftCardCode)) {
            "Gift card ${payment.giftCardCode} was charged and is gone"
        }
        return giftCardRepository.save(giftCard.deposit(payment.amount))
    }
}
