package com.example.shop.payment

class PaymentFailedException(
    val errorType: ErrorType,
    val orderId: String,
    cause: Throwable?,
) : RuntimeException("Card payment of order $orderId failed: $errorType", cause) {

    enum class ErrorType {
        DECLINED,
        PROVIDER_UNAVAILABLE,
    }
}
