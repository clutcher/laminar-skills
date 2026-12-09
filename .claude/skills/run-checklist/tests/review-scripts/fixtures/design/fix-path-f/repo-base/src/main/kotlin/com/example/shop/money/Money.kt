package com.example.shop.money

@JvmInline
value class Money(val amountInCents: Long) : Comparable<Money> {

    init {
        require(amountInCents >= 0) { "A money amount is never negative, got $amountInCents cents" }
    }

    operator fun plus(other: Money): Money = Money(amountInCents + other.amountInCents)

    operator fun minus(other: Money): Money = Money(amountInCents - other.amountInCents)

    operator fun times(quantity: Int): Money = Money(amountInCents * quantity)

    fun calculatePercent(percent: Int): Money = Money(amountInCents * percent / 100)

    override fun compareTo(other: Money): Int = amountInCents.compareTo(other.amountInCents)

    companion object {
        val ZERO = Money(0)

        fun calculateSum(amounts: List<Money>): Money {
            var sum = ZERO
            for (amount in amounts) {
                sum += amount
            }
            return sum
        }
    }
}
