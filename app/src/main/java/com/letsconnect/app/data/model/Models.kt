package com.letsconnect.app.data.model

import androidx.annotation.DrawableRes

enum class UserRole {
    CALLER,
    LISTENER
}

enum class ConnectionMode {
    LIVE_BACKEND,
    LOCAL_PREVIEW
}

data class TopicCategory(
    val id: Int,
    val name: String,
    val slug: String,
    val description: String,
    val emoji: String = "✨"
)

data class ListenerCompanion(
    val id: String,
    val userId: String,
    val nickname: String,
    @DrawableRes val avatarRes: Int,
    val languages: List<String>,
    val bio: String,
    val pricePerMinuteCoins: Int,
    val isOnline: Boolean,
    val isOnCall: Boolean,
    val ratingAvg: Double,
    val totalReviews: Int,
    val totalCallsCompleted: Int,
    val categoryIds: List<Int>,
    val voiceIntroDurationSec: Int = 5
)

data class CallTokenSession(
    val callSessionId: String,
    val channelName: String,
    val agoraAppId: String,
    val agoraToken: String,
    val ratePerMinuteCoins: Int,
    val isHostReceiving: Boolean = false
)

data class VirtualGift(
    val id: Int,
    val name: String,
    val emoji: String,
    val coinPrice: Int
)

data class CoinPackage(
    val productId: String,
    val title: String,
    val coinAmount: Int,
    val bonusCoins: Int,
    val priceInrLabel: String,
    val badge: String? = null
)

data class WalletTransaction(
    val id: String,
    val title: String,
    val subtitle: String,
    val coinDelta: Int,
    val timestampLabel: String
)

data class ChatMessageItem(
    val id: String,
    val isFromMe: Boolean,
    val text: String,
    val timeLabel: String
)

data class CrisisHelpline(
    val name: String,
    val phoneNumber: String,
    val description: String,
    val hours: String
)

enum class HostApplicationStatus {
    NOT_APPLIED,
    PENDING_REVIEW,
    APPROVED
}

data class HostRegistration(
    val fullName: String,
    val gender: String,
    val languages: List<String>,
    val timeSlots: List<String>
)

data class UserSession(
    val userId: String,
    val phoneNumber: String,
    val nickname: String,
    val accessToken: String,
    val role: UserRole = UserRole.CALLER,
    val hostStatus: HostApplicationStatus = HostApplicationStatus.NOT_APPLIED,
    val hostRegistration: HostRegistration? = null,
    val hostRatePerMin: Int = 12,
    val hostPayoutPercent: Int = 60,
    val isHostOnline: Boolean = false,
    val connectionMode: ConnectionMode = ConnectionMode.LOCAL_PREVIEW
)

data class IncomingCallOffer(
    val callSessionId: String,
    val channelName: String,
    val callerNickname: String,
    @DrawableRes val callerAvatarRes: Int,
    val categoryName: String,
    val ratePerMinuteCoins: Int
)
