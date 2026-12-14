package com.letsconnect.app.data.repository

import com.letsconnect.app.BuildConfig
import com.letsconnect.app.R
import com.letsconnect.app.data.model.CallTokenSession
import com.letsconnect.app.data.model.ChatMessageItem
import com.letsconnect.app.data.model.CoinPackage
import com.letsconnect.app.data.model.ConnectionMode
import com.letsconnect.app.data.model.CrisisHelpline
import com.letsconnect.app.data.model.ListenerCompanion
import com.letsconnect.app.data.model.TopicCategory
import com.letsconnect.app.data.model.UserSession
import com.letsconnect.app.data.model.VirtualGift
import com.letsconnect.app.data.model.WalletTransaction
import com.letsconnect.app.data.remote.LetsConnectApiClient
import java.util.UUID

class LetsConnectRepository(
    private val apiClient: LetsConnectApiClient = LetsConnectApiClient()
) {
    val categories: List<TopicCategory> = listOf(
        TopicCategory(1, "Friends", "friends", "Lighthearted, fun conversations with friendly people.", "👋"),
        TopicCategory(2, "Late Night", "late-night-talks", "Find a night-owl companion to unwind and talk.", "🌙"),
        TopicCategory(3, "Relationship", "relationship", "Friendly banter and perspective on dating & bonds.", "💞"),
        TopicCategory(4, "Confidence", "confidence", "Positive encouragement, mindset and everyday wins.", "⚡"),
        TopicCategory(5, "Support", "support", "Warm, judgment-free active listening whenever you need.", "🤝"),
        TopicCategory(6, "Music & Movies", "music-movies", "Discuss tracks, cinema, indie playlists and shows.", "🎧")
    )

    val languages: List<String> = listOf(
        "All", "Hindi", "English", "Tamil", "Telugu", "Bengali", "Kannada", "Punjabi", "Marathi"
    )

    val coinPackages: List<CoinPackage> = listOf(
        CoinPackage("com.connecto.coins_50", "Starter Pack", 50, 0, "₹49"),
        CoinPackage("com.connecto.coins_120", "Popular Pack", 100, 20, "₹99", badge = "Most Popular"),
        CoinPackage("com.connecto.coins_350", "Value Pack", 300, 50, "₹249", badge = "+50 Bonus"),
        CoinPackage("com.connecto.coins_800", "Mega Pack", 650, 150, "₹499", badge = "Best Value")
    )

    val virtualGifts: List<VirtualGift> = listOf(
        VirtualGift(1, "Red Rose", "🌹", 5),
        VirtualGift(2, "Warm Chai", "☕", 10),
        VirtualGift(3, "Chocolate", "🍫", 25),
        VirtualGift(4, "Big Heart", "💖", 50),
        VirtualGift(5, "Crown", "👑", 100)
    )

    val crisisHelplines: List<CrisisHelpline> = listOf(
        CrisisHelpline("Tele-MANAS (Govt of India)", "14416", "National Tele Mental Health Programme of India", "24/7"),
        CrisisHelpline("KIRAN Helpline", "1800-599-0019", "National mental health support helpline", "24/7"),
        CrisisHelpline("Vandrevala Foundation", "+91 9999 666 555", "Free emotional support & crisis care", "24/7"),
        CrisisHelpline("AASRA Helpline", "+91 98204 66726", "Confidential support & crisis intervention", "24/7")
    )

    fun seedCompanions(): List<ListenerCompanion> = listOf(
        ListenerCompanion(
            id = "lst-ananya",
            userId = "usr-ananya",
            nickname = "Ananya · Night Owl",
            avatarRes = R.drawable.img_avatar_ananya_1797259779196,
            languages = listOf("Hindi", "English", "Punjabi"),
            bio = "Indie playlists, 2 AM chai stories, and cozy zero-judgment conversations. Let's unwind!",
            pricePerMinuteCoins = 10,
            isOnline = true,
            isOnCall = false,
            ratingAvg = 4.9,
            totalReviews = 318,
            totalCallsCompleted = 640,
            categoryIds = listOf(1, 2, 3)
        ),
        ListenerCompanion(
            id = "lst-kabir",
            userId = "usr-kabir",
            nickname = "Kabir · Film Buff",
            avatarRes = R.drawable.img_avatar_kabir_1797259777743,
            languages = listOf("Hindi", "English", "Marathi"),
            bio = "Cinema, cricket banter, startup stories, and honest life talks. Always up for a good laugh.",
            pricePerMinuteCoins = 12,
            isOnline = true,
            isOnCall = false,
            ratingAvg = 4.8,
            totalReviews = 214,
            totalCallsCompleted = 420,
            categoryIds = listOf(1, 3, 5, 6)
        ),
        ListenerCompanion(
            id = "lst-meera",
            userId = "usr-meera",
            nickname = "Meera · Cozy Reads",
            avatarRes = R.drawable.img_avatar_meera_1797259779094,
            languages = listOf("English", "Tamil", "Kannada"),
            bio = "Design nerd, sci-fi books, lo-fi beats & meaningful friendships across cities.",
            pricePerMinuteCoins = 15,
            isOnline = true,
            isOnCall = false,
            ratingAvg = 4.95,
            totalReviews = 412,
            totalCallsCompleted = 890,
            categoryIds = listOf(2, 4, 5, 6)
        ),
        ListenerCompanion(
            id = "lst-rohan",
            userId = "usr-rohan",
            nickname = "Rohan · Squad Lead",
            avatarRes = R.drawable.img_avatar_rohan_1797259798212,
            languages = listOf("Hindi", "Telugu", "English"),
            bio = "Valorant & FIFA nights, travel checklists, college stories and chill acoustic jams.",
            pricePerMinuteCoins = 8,
            isOnline = true,
            isOnCall = true,
            ratingAvg = 4.7,
            totalReviews = 156,
            totalCallsCompleted = 305,
            categoryIds = listOf(1, 4, 5)
        )
    )

    fun seedInitialChats(): Map<String, List<ChatMessageItem>> = mapOf(
        "lst-ananya" to listOf(
            ChatMessageItem(
                id = "msg-init-1",
                isFromMe = false,
                text = "Hey there! Welcome to LetsConnect. What's on your playlist tonight?",
                timeLabel = "Just now"
            )
        ),
        "lst-kabir" to listOf(
            ChatMessageItem(
                id = "msg-init-2",
                isFromMe = false,
                text = "Hi! Seen any great movies lately? Always down for a quick chat or call.",
                timeLabel = "12m ago"
            )
        )
    )

    fun seedInitialTransactions(): List<WalletTransaction> = listOf(
        WalletTransaction(
            id = "tx-welcome",
            title = "Welcome Bonus Coins",
            subtitle = "Instant starter gift for your first voice call",
            coinDelta = +100,
            timestampLabel = "Today"
        )
    )

    suspend fun requestOtp(phoneNumber: String): ConnectionMode {
        val result = apiClient.sendOtp(phoneNumber)
        return if (result.isSuccess) ConnectionMode.LIVE_BACKEND else ConnectionMode.LOCAL_PREVIEW
    }

    suspend fun verifyOtp(phoneNumber: String, otp: String): Pair<UserSession, Int> {
        val remote = apiClient.verifyOtp(phoneNumber, otp).getOrNull()
        return if (remote != null && remote.accessToken.isNotBlank()) {
            val session = UserSession(
                userId = remote.user?.id?.ifBlank { UUID.randomUUID().toString() }
                    ?: UUID.randomUUID().toString(),
                phoneNumber = phoneNumber,
                nickname = remote.user?.nickname?.ifBlank { "Anonymous Friend" }
                    ?: "Anonymous Friend",
                accessToken = remote.accessToken,
                connectionMode = ConnectionMode.LIVE_BACKEND
            )
            session to remote.coinBalance.coerceAtLeast(100)
        } else {
            val session = UserSession(
                userId = "local-${UUID.randomUUID().toString().take(8)}",
                phoneNumber = phoneNumber,
                nickname = "Anonymous Friend",
                accessToken = "local-session-token",
                connectionMode = ConnectionMode.LOCAL_PREVIEW
            )
            session to 100
        }
    }

    suspend fun initiateCall(
        session: UserSession,
        companion: ListenerCompanion,
        categoryId: Int?
    ): CallTokenSession {
        val remote = if (session.connectionMode == ConnectionMode.LIVE_BACKEND) {
            apiClient.initiateCall(
                accessToken = session.accessToken,
                callerId = session.userId,
                listenerId = companion.userId,
                categoryId = categoryId
            ).getOrNull()
        } else {
            null
        }

        return if (remote != null) {
            CallTokenSession(
                callSessionId = remote.callSessionId,
                channelName = remote.channelName,
                agoraAppId = remote.agoraAppId.ifBlank { BuildConfig.AGORA_APP_ID },
                agoraToken = remote.agoraToken,
                ratePerMinuteCoins = remote.ratePerMinuteCoins
            )
        } else {
            CallTokenSession(
                callSessionId = "call-${UUID.randomUUID().toString().take(8)}",
                channelName = "call_${session.userId}_${companion.userId}",
                agoraAppId = BuildConfig.AGORA_APP_ID,
                agoraToken = "local_rtc_token",
                ratePerMinuteCoins = companion.pricePerMinuteCoins
            )
        }
    }

    suspend fun sandboxConnectCall(session: UserSession, callSessionId: String) {
        if (session.connectionMode == ConnectionMode.LIVE_BACKEND) {
            apiClient.sandboxConnectCall(session.accessToken, callSessionId)
        }
    }

    suspend fun purchaseCoinPack(session: UserSession, productId: String): Int? {
        if (session.connectionMode != ConnectionMode.LIVE_BACKEND) {
            return null
        }
        val orderId = "SANDBOX_ORD_${System.currentTimeMillis()}"
        return apiClient.verifySandboxPurchase(
            accessToken = session.accessToken,
            userId = session.userId,
            productId = productId,
            orderId = orderId
        ).getOrNull()
    }

    suspend fun endCall(session: UserSession, callSessionId: String) {
        if (session.connectionMode == ConnectionMode.LIVE_BACKEND) {
            apiClient.endCall(session.accessToken, callSessionId)
        }
    }
}
