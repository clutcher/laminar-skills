package com.example.shop.payment

import com.example.shop.money.Money
import org.springframework.beans.factory.annotation.Value
import org.springframework.stereotype.Component
import org.springframework.web.client.HttpClientErrorException
import org.springframework.web.client.RestClient
import org.springframework.web.client.RestClientException

@Component
class PaymentClient(
    restClientBuilder: RestClient.Builder,
    @Value("\${payment.base-url}") paymentBaseUrl: String,
) {

    private val restClient: RestClient = restClientBuilder.baseUrl(paymentBaseUrl).build()

    fun chargeCard(charge: CardCharge): CardPaymentReceipt {
        val response = try {
            restClient.post()
                .uri("/charges")
                .body(ChargeRequest(charge.orderId, charge.amount.amountInCents, charge.cardToken))
                .retrieve()
                .body(ChargeResponse::class.java)
        } catch (exception: HttpClientErrorException) {
            throw PaymentFailedException(PaymentFailedException.ErrorType.DECLINED, charge.orderId, exception)
        } catch (exception: RestClientException) {
            throw PaymentFailedException(PaymentFailedException.ErrorType.PROVIDER_UNAVAILABLE, charge.orderId, exception)
        }

        if (response == null) {
            throw PaymentFailedException(PaymentFailedException.ErrorType.PROVIDER_UNAVAILABLE, charge.orderId, null)
        }
        return CardPaymentReceipt(response.paymentId, charge.amount)
    }

    private data class ChargeRequest(
        val reference: String,
        val amountInCents: Long,
        val cardToken: String,
    )

    private data class ChargeResponse(
        val paymentId: String,
    )
}
