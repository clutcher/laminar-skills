package com.example.shop.invoice

interface InvoiceRepository {

    fun save(invoice: Invoice): Invoice
}
