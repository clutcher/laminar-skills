package com.example.shop.shipping

interface ShipmentRepository {

    fun save(shipment: Shipment): Shipment
}
