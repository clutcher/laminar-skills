package com.example.shop.order

class OrderRejectedException(
    val errorType: ErrorType,
    val rejectedValue: String,
) : RuntimeException("Order rejected, $errorType: $rejectedValue") {

    enum class ErrorType {
        UNKNOWN_PRODUCT,
        UNKNOWN_COUPON,
        EXPIRED_COUPON,
    }
}
