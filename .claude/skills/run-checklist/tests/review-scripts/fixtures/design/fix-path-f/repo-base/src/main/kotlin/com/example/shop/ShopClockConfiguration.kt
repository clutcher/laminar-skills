package com.example.shop

import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import java.time.Clock

@Configuration
class ShopClockConfiguration {

    @Bean("clock")
    fun createClock(): Clock = Clock.systemUTC()
}
