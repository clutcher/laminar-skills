package com.example.shop.coupon

interface CouponRepository {

    fun findByCode(code: String): Coupon?
}
