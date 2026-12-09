package com.example.shop.shipping

import org.springframework.stereotype.Service
import java.time.Clock
import java.time.DayOfWeek
import java.time.LocalDate

@Service
class ShipmentScheduler(
    private val shipmentRepository: ShipmentRepository,
    private val clock: Clock,
) {

    fun scheduleShipment(orderId: String, address: ShippingAddress): Shipment {
        val dispatchOn = calculateNextWorkingDay(LocalDate.now(clock))

        return shipmentRepository.save(Shipment(orderId, address, dispatchOn))
    }

    private fun calculateNextWorkingDay(today: LocalDate): LocalDate {
        var day = today.plusDays(1)
        while (isWeekend(day)) {
            day = day.plusDays(1)
        }
        return day
    }

    private fun isWeekend(day: LocalDate): Boolean =
        day.dayOfWeek == DayOfWeek.SATURDAY || day.dayOfWeek == DayOfWeek.SUNDAY
}
