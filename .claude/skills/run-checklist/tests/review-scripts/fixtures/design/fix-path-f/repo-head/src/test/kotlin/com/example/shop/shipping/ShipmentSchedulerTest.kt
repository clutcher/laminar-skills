package com.example.shop.shipping

import org.junit.jupiter.api.Test
import java.time.Clock
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneOffset
import kotlin.test.assertEquals

class ShipmentSchedulerTest {

    private val address = ShippingAddress("Ada Example", "1 Market Street", "Springfield", "12345", "US")

    @Test
    fun `scheduleShipment dispatches an order placed on a Friday on the next Monday`() {
        val friday = Instant.parse("2026-03-13T16:00:00Z")
        val nextMonday = LocalDate.of(2026, 3, 16)
        val scheduler = ShipmentScheduler(KeepingShipmentRepository(), Clock.fixed(friday, ZoneOffset.UTC))

        val shipment = scheduler.scheduleShipment("order-1", address)

        assertEquals(nextMonday, shipment.dispatchOn)
    }

    @Test
    fun `scheduleShipment dispatches an order placed on a Tuesday on the Wednesday`() {
        val tuesday = Instant.parse("2026-03-10T16:00:00Z")
        val wednesday = LocalDate.of(2026, 3, 11)
        val scheduler = ShipmentScheduler(KeepingShipmentRepository(), Clock.fixed(tuesday, ZoneOffset.UTC))

        val shipment = scheduler.scheduleShipment("order-1", address)

        assertEquals(wednesday, shipment.dispatchOn)
    }

    private class KeepingShipmentRepository : ShipmentRepository {
        override fun save(shipment: Shipment): Shipment = shipment
    }
}
