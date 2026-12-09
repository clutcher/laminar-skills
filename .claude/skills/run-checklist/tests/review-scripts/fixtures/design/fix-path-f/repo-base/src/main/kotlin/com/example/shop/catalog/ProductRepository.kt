package com.example.shop.catalog

interface ProductRepository {

    fun findAllById(ids: Collection<String>): List<Product>
}
