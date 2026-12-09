package com.example.shop.catalog

import com.example.shop.money.Money

data class Product(
    val id: String,
    val name: String,
    val price: Money,
)
