package com.letsconnect.app.data.remote

import com.letsconnect.app.BuildConfig
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.Serializable
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import java.util.concurrent.TimeUnit

@Serializable
data class SendOtpPayload(val phoneNumber: String)

@Serializable
data class VerifyOtpPayload(val phoneNumber: String, val otp: String)

@Serializable
data class AuthUserDto(
    val id: String = "",
    val nickname: String = "Anonymous Friend",
    val avatarUrl: String = ""
)

@Serializable
data class AuthResponseDto(
    val accessToken: String = "",
    val refreshToken: String = "",
    val user: AuthUserDto? = null,
    val coinBalance: Int = 100
)

@Serializable
data class CallInitiatePayload(
    val callerId: String,
    val listenerId: String,
    val categoryId: Int? = null
)

@Serializable
data class CallTokenDto(
    val callSessionId: String,
    val channelName: String,
    val agoraAppId: String = "",
    val agoraToken: String = "",
    val ratePerMinuteCoins: Int = 10
)

class LetsConnectApiClient {
    private val json = Json {
        ignoreUnknownKeys = true
        isLenient = true
    }

    private val client = OkHttpClient.Builder()
        .connectTimeout(2500, TimeUnit.MILLISECONDS)
        .readTimeout(3000, TimeUnit.MILLISECONDS)
        .writeTimeout(3000, TimeUnit.MILLISECONDS)
        .build()

    private val baseUrl: String = BuildConfig.API_BASE_URL.trimEnd('/')
    private val mediaType = "application/json; charset=utf-8".toMediaType()

    suspend fun sendOtp(phoneNumber: String): Result<Unit> = withContext(Dispatchers.IO) {
        runCatching {
            val body = json.encodeToString(SendOtpPayload(phoneNumber)).toRequestBody(mediaType)
            val request = Request.Builder()
                .url("$baseUrl/auth/send-otp")
                .post(body)
                .build()
            client.newCall(request).execute().use { response ->
                if (!response.isSuccessful) {
                    error("HTTP ${response.code}")
                }
            }
        }
    }

    suspend fun verifyOtp(phoneNumber: String, otp: String): Result<AuthResponseDto> =
        withContext(Dispatchers.IO) {
            runCatching {
                val body = json.encodeToString(VerifyOtpPayload(phoneNumber, otp))
                    .toRequestBody(mediaType)
                val request = Request.Builder()
                    .url("$baseUrl/auth/verify-otp")
                    .post(body)
                    .build()
                client.newCall(request).execute().use { response ->
                    val raw = response.body?.string().orEmpty()
                    if (!response.isSuccessful || raw.isBlank()) {
                        error("HTTP ${response.code}")
                    }
                    json.decodeFromString<AuthResponseDto>(raw)
                }
            }
        }

    suspend fun initiateCall(
        accessToken: String,
        callerId: String,
        listenerId: String,
        categoryId: Int?
    ): Result<CallTokenDto> = withContext(Dispatchers.IO) {
        runCatching {
            val body = json.encodeToString(
                CallInitiatePayload(
                    callerId = callerId,
                    listenerId = listenerId,
                    categoryId = categoryId
                )
            ).toRequestBody(mediaType)
            val request = Request.Builder()
                .url("$baseUrl/calls")
                .addHeader("Authorization", "Bearer $accessToken")
                .post(body)
                .build()
            client.newCall(request).execute().use { response ->
                val raw = response.body?.string().orEmpty()
                if (!response.isSuccessful || raw.isBlank()) {
                    error("HTTP ${response.code}")
                }
                json.decodeFromString<CallTokenDto>(raw)
            }
        }
    }

    suspend fun endCall(accessToken: String, callSessionId: String): Result<Unit> =
        withContext(Dispatchers.IO) {
            runCatching {
                val request = Request.Builder()
                    .url("$baseUrl/calls/$callSessionId/end")
                    .addHeader("Authorization", "Bearer $accessToken")
                    .post("{}".toRequestBody(mediaType))
                    .build()
                client.newCall(request).execute().close()
            }
        }

    suspend fun sandboxConnectCall(
        accessToken: String,
        callSessionId: String
    ): Result<CallTokenDto> = withContext(Dispatchers.IO) {
        runCatching {
            val request = Request.Builder()
                .url("$baseUrl/calls/$callSessionId/sandbox-connect")
                .addHeader("Authorization", "Bearer $accessToken")
                .post("{}".toRequestBody(mediaType))
                .build()
            client.newCall(request).execute().use { response ->
                val raw = response.body?.string().orEmpty()
                if (!response.isSuccessful || raw.isBlank()) {
                    error("HTTP ${response.code}")
                }
                json.decodeFromString<CallTokenDto>(raw)
            }
        }
    }

    suspend fun verifySandboxPurchase(
        accessToken: String,
        userId: String,
        productId: String,
        orderId: String
    ): Result<Int> = withContext(Dispatchers.IO) {
        runCatching {
            val payload = SandboxPurchasePayload(
                userId = userId,
                signedData = "MOCK_PURCHASE:$orderId",
                signature = "MOCK",
                productId = productId,
                orderId = orderId
            )
            val request = Request.Builder()
                .url("$baseUrl/me/wallet/verify-play-purchase")
                .addHeader("Authorization", "Bearer $accessToken")
                .post(json.encodeToString(payload).toRequestBody(mediaType))
                .build()
            client.newCall(request).execute().use { response ->
                val raw = response.body?.string().orEmpty()
                if (!response.isSuccessful || raw.isBlank()) {
                    error("HTTP ${response.code}")
                }
                json.decodeFromString<SandboxPurchaseResponseDto>(raw).newBalance
            }
        }
    }
}

@Serializable
data class SandboxPurchasePayload(
    val userId: String,
    val signedData: String,
    val signature: String,
    val productId: String,
    val orderId: String
)

@Serializable
data class SandboxPurchaseResponseDto(
    val status: String = "",
    val newBalance: Int = 0
)
