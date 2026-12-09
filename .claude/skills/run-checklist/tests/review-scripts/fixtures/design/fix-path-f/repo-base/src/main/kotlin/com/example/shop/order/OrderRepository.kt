package com.example.shop.order

interface OrderRepository {

    fun save(order: Order): Order
}
