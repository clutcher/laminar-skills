package com.example.shop

import com.example.shop.giftcard.model.UnknownGiftCardException
import com.example.shop.order.OrderRejectedException
import com.example.shop.payment.PaymentFailedException
import org.springframework.http.HttpStatus
import org.springframework.http.ProblemDetail
import org.springframework.web.bind.annotation.ExceptionHandler
import org.springframework.web.bind.annotation.RestControllerAdvice

@RestControllerAdvice
class ShopExceptionHandler {

    @ExceptionHandler(OrderRejectedException::class)
    fun handleOrderRejected(exception: OrderRejectedException): ProblemDetail {
        val problem = ProblemDetail.forStatus(HttpStatus.UNPROCESSABLE_ENTITY)
        problem.title = exception.errorType.name
        problem.detail = exception.rejectedValue
        return problem
    }

    @ExceptionHandler(PaymentFailedException::class)
    fun handlePaymentFailed(exception: PaymentFailedException): ProblemDetail {
        val status = when (exception.errorType) {
            PaymentFailedException.ErrorType.DECLINED -> HttpStatus.PAYMENT_REQUIRED
            PaymentFailedException.ErrorType.PROVIDER_UNAVAILABLE -> HttpStatus.SERVICE_UNAVAILABLE
        }

        val problem = ProblemDetail.forStatus(status)
        problem.title = exception.errorType.name
        return problem
    }

    @ExceptionHandler(UnknownGiftCardException::class)
    fun handleUnknownGiftCard(exception: UnknownGiftCardException): ProblemDetail {
        val problem = ProblemDetail.forStatus(HttpStatus.UNPROCESSABLE_ENTITY)
        problem.title = "UNKNOWN_GIFT_CARD"
        problem.detail = exception.giftCardCode
        return problem
    }
}
