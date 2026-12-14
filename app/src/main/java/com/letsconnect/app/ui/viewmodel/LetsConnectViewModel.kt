package com.letsconnect.app.ui.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.letsconnect.app.R
import com.letsconnect.app.data.model.CallTokenSession
import com.letsconnect.app.data.model.ChatMessageItem
import com.letsconnect.app.data.model.CoinPackage
import com.letsconnect.app.data.model.CrisisHelpline
import com.letsconnect.app.data.model.HostApplicationStatus
import com.letsconnect.app.data.model.HostRegistration
import com.letsconnect.app.data.model.IncomingCallOffer
import com.letsconnect.app.data.model.ListenerCompanion
import com.letsconnect.app.data.model.TopicCategory
import com.letsconnect.app.data.model.UserRole
import com.letsconnect.app.data.model.UserSession
import com.letsconnect.app.data.model.VirtualGift
import com.letsconnect.app.data.model.WalletTransaction
import com.letsconnect.app.data.repository.LetsConnectRepository
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.util.UUID

data class ActiveCallState(
    val companion: ListenerCompanion,
    val callToken: CallTokenSession,
    val isConnected: Boolean = false,
    val isMuted: Boolean = false,
    val isSpeakerOn: Boolean = true,
    val durationSeconds: Int = 0,
    val activeGiftBanner: String? = null,
    val coinsSpentThisCall: Int = 0,
    val coinsEarnedThisCall: Int = 0
)

data class LetsConnectUiState(
    val session: UserSession? = null,
    val isAuthLoading: Boolean = false,
    val isOtpSent: Boolean = false,
    val resendCountdownSec: Int = 0,
    val authError: String? = null,
    val coinBalance: Int = 100,
    val earnedCoins: Int = 240,
    val categories: List<TopicCategory> = emptyList(),
    val languages: List<String> = emptyList(),
    val selectedCategoryId: Int? = null,
    val selectedLanguage: String = "All",
    val companions: List<ListenerCompanion> = emptyList(),
    val blockedIds: Set<String> = emptySet(),
    val playingVoiceIntroId: String? = null,
    val voiceIntroProgress: Float = 0f,
    val chatsByCompanionId: Map<String, List<ChatMessageItem>> = emptyMap(),
    val transactions: List<WalletTransaction> = emptyList(),
    val coinPackages: List<CoinPackage> = emptyList(),
    val virtualGifts: List<VirtualGift> = emptyList(),
    val helplines: List<CrisisHelpline> = emptyList(),
    val activeCall: ActiveCallState? = null,
    val incomingCall: IncomingCallOffer? = null,
    val rechargeRequiredCoins: Int? = null,
    val statusSnackbar: String? = null
)

class LetsConnectViewModel(
    private val repository: LetsConnectRepository = LetsConnectRepository()
) : ViewModel() {

    private val _uiState = MutableStateFlow(
        LetsConnectUiState(
            categories = repository.categories,
            languages = repository.languages,
            companions = repository.seedCompanions(),
            chatsByCompanionId = repository.seedInitialChats(),
            transactions = repository.seedInitialTransactions(),
            coinPackages = repository.coinPackages,
            virtualGifts = repository.virtualGifts,
            helplines = repository.crisisHelplines
        )
    )
    val uiState: StateFlow<LetsConnectUiState> = _uiState.asStateFlow()

    private var otpCountdownJob: Job? = null
    private var voicePreviewJob: Job? = null
    private var callTimerJob: Job? = null
    private var giftBannerJob: Job? = null

    fun sendOtp(rawPhone: String) {
        val digits = rawPhone.filter { it.isDigit() }
        if (digits.length < 10) {
            _uiState.update { it.copy(authError = "Please enter a valid 10-digit mobile number") }
            return
        }
        val formatted = if (rawPhone.startsWith("+")) rawPhone.trim() else "+91${digits.takeLast(10)}"
        viewModelScope.launch {
            _uiState.update { it.copy(isAuthLoading = true, authError = null) }
            repository.requestOtp(formatted)
            _uiState.update {
                it.copy(
                    isAuthLoading = false,
                    isOtpSent = true,
                    resendCountdownSec = 30
                )
            }
            startOtpCountdown()
        }
    }

    private fun startOtpCountdown() {
        otpCountdownJob?.cancel()
        otpCountdownJob = viewModelScope.launch {
            while (_uiState.value.resendCountdownSec > 0) {
                delay(1000L)
                _uiState.update {
                    it.copy(resendCountdownSec = (it.resendCountdownSec - 1).coerceAtLeast(0))
                }
            }
        }
    }

    fun editPhoneNumber() {
        otpCountdownJob?.cancel()
        _uiState.update { it.copy(isOtpSent = false, authError = null, resendCountdownSec = 0) }
    }

    fun verifyOtp(rawPhone: String, otp: String) {
        val cleanOtp = otp.filter { it.isDigit() }
        if (cleanOtp.length != 6) {
            _uiState.update { it.copy(authError = "Please enter the 6-digit verification code") }
            return
        }
        val digits = rawPhone.filter { it.isDigit() }
        val formatted = if (rawPhone.startsWith("+")) rawPhone.trim() else "+91${digits.takeLast(10)}"
        viewModelScope.launch {
            _uiState.update { it.copy(isAuthLoading = true, authError = null) }
            val (session, balance) = repository.verifyOtp(formatted, cleanOtp)
            otpCountdownJob?.cancel()
            _uiState.update {
                it.copy(
                    session = session,
                    coinBalance = balance,
                    isAuthLoading = false,
                    isOtpSent = false
                )
            }
        }
    }

    fun signOut() {
        endActiveCall(silent = true)
        voicePreviewJob?.cancel()
        otpCountdownJob?.cancel()
        _uiState.update {
            it.copy(
                session = null,
                isOtpSent = false,
                resendCountdownSec = 0,
                incomingCall = null,
                playingVoiceIntroId = null,
                voiceIntroProgress = 0f,
                rechargeRequiredCoins = null,
                selectedCategoryId = null,
                selectedLanguage = "All",
                statusSnackbar = null,
                authError = null
            )
        }
    }

    fun selectCategory(categoryId: Int?) {
        _uiState.update { it.copy(selectedCategoryId = categoryId) }
    }

    fun selectLanguage(language: String) {
        _uiState.update { it.copy(selectedLanguage = language) }
    }

    fun submitHostRegistration(
        fullName: String,
        gender: String,
        languages: List<String>,
        timeSlots: List<String>
    ) {
        val cleanName = fullName.trim()
        if (cleanName.length < 2 || gender.isBlank() || languages.isEmpty() || timeSlots.isEmpty()) {
            return
        }
        _uiState.update { state ->
            val current = state.session ?: return@update state
            state.copy(
                session = current.copy(
                    nickname = cleanName,
                    hostStatus = HostApplicationStatus.PENDING_REVIEW,
                    hostRegistration = HostRegistration(
                        fullName = cleanName,
                        gender = gender,
                        languages = languages,
                        timeSlots = timeSlots
                    ),
                    isHostOnline = false
                ),
                statusSnackbar = "Registration submitted! We will get back to you soon."
            )
        }
    }

    fun approveHostAsAdminPreview(adminRatePerMin: Int = 12, adminPayoutPercent: Int = 60) {
        _uiState.update { state ->
            val current = state.session ?: return@update state
            state.copy(
                session = current.copy(
                    role = UserRole.LISTENER,
                    hostStatus = HostApplicationStatus.APPROVED,
                    hostRatePerMin = adminRatePerMin,
                    hostPayoutPercent = adminPayoutPercent,
                    isHostOnline = true
                ),
                statusSnackbar = "Host approved by Admin (${adminRatePerMin} coins/min · ${adminPayoutPercent}% share)"
            )
        }
    }

    fun setHostOnline(online: Boolean) {
        _uiState.update { state ->
            val current = state.session ?: return@update state
            if (current.hostStatus != HostApplicationStatus.APPROVED) return@update state
            state.copy(
                session = current.copy(isHostOnline = online),
                statusSnackbar = if (online) "Host status: Online & ready for calls" else "Host status: Offline"
            )
        }
    }

    fun toggleVoicePreview(companion: ListenerCompanion) {
        if (_uiState.value.playingVoiceIntroId == companion.id) {
            voicePreviewJob?.cancel()
            _uiState.update { it.copy(playingVoiceIntroId = null, voiceIntroProgress = 0f) }
            return
        }
        voicePreviewJob?.cancel()
        _uiState.update {
            it.copy(
                playingVoiceIntroId = companion.id,
                voiceIntroProgress = 0f
            )
        }
        voicePreviewJob = viewModelScope.launch {
            val steps = 50
            val stepDelay = (companion.voiceIntroDurationSec * 1000L) / steps
            for (i in 1..steps) {
                delay(stepDelay)
                _uiState.update { it.copy(voiceIntroProgress = i / steps.toFloat()) }
            }
            _uiState.update { it.copy(playingVoiceIntroId = null, voiceIntroProgress = 0f) }
        }
    }

    private var isStartingCall = false

    fun startCall(companion: ListenerCompanion, onStarted: () -> Unit) {
        val state = _uiState.value
        val session = state.session ?: return
        if (isStartingCall || state.activeCall != null) {
            return
        }
        if (companion.id in state.blockedIds) {
            _uiState.update { it.copy(statusSnackbar = "${companion.nickname} is blocked") }
            return
        }
        if (!companion.isOnline) {
            _uiState.update { it.copy(statusSnackbar = "${companion.nickname} is currently offline") }
            return
        }
        if (companion.isOnCall) {
            _uiState.update { it.copy(statusSnackbar = "${companion.nickname} is currently on another call") }
            return
        }
        if (state.coinBalance < companion.pricePerMinuteCoins) {
            _uiState.update { it.copy(rechargeRequiredCoins = companion.pricePerMinuteCoins) }
            return
        }
        isStartingCall = true
        viewModelScope.launch {
            try {
                val token = repository.initiateCall(session, companion, state.selectedCategoryId)
                _uiState.update {
                    it.copy(
                        activeCall = ActiveCallState(
                            companion = companion,
                            callToken = token,
                            isConnected = false
                        )
                    )
                }
                onStarted()
                beginCallSimulationLoop()
            } finally {
                isStartingCall = false
            }
        }
    }

    fun simulateIncomingCall() {
        val rate = _uiState.value.session?.hostRatePerMin ?: 12
        _uiState.update {
            it.copy(
                incomingCall = IncomingCallOffer(
                    callSessionId = "inc-${UUID.randomUUID().toString().take(8)}",
                    channelName = "incoming_host_channel",
                    callerNickname = "Midnight Listener #42",
                    callerAvatarRes = R.drawable.img_avatar_rohan_1797259798212,
                    categoryName = "Late Night Talks",
                    ratePerMinuteCoins = rate
                )
            )
        }
    }

    fun acceptIncomingCall(onAccepted: () -> Unit) {
        val offer = _uiState.value.incomingCall ?: return
        val callerAsCompanion = ListenerCompanion(
            id = "caller-live",
            userId = "caller-live",
            nickname = offer.callerNickname,
            avatarRes = offer.callerAvatarRes,
            languages = listOf("Hindi", "English"),
            bio = "Caller connected via ${offer.categoryName}",
            pricePerMinuteCoins = offer.ratePerMinuteCoins,
            isOnline = true,
            isOnCall = true,
            ratingAvg = 5.0,
            totalReviews = 1,
            totalCallsCompleted = 1,
            categoryIds = listOf(2)
        )
        val token = CallTokenSession(
            callSessionId = offer.callSessionId,
            channelName = offer.channelName,
            agoraAppId = "",
            agoraToken = "host_accept_token",
            ratePerMinuteCoins = offer.ratePerMinuteCoins,
            isHostReceiving = true
        )
        _uiState.update {
            it.copy(
                incomingCall = null,
                activeCall = ActiveCallState(
                    companion = callerAsCompanion,
                    callToken = token,
                    isConnected = false
                )
            )
        }
        onAccepted()
        beginCallSimulationLoop()
    }

    fun declineIncomingCall() {
        _uiState.update {
            it.copy(
                incomingCall = null,
                statusSnackbar = "Incoming call declined"
            )
        }
    }

    private fun beginCallSimulationLoop() {
        callTimerJob?.cancel()
        callTimerJob = viewModelScope.launch {
            delay(1600L)
            val currentSession = _uiState.value.session
            val currentCallId = _uiState.value.activeCall?.callToken?.callSessionId
            if (currentSession != null && currentCallId != null) {
                repository.sandboxConnectCall(currentSession, currentCallId)
            }
            _uiState.update { state ->
                val call = state.activeCall ?: return@update state
                state.copy(activeCall = call.copy(isConnected = true))
            }
            while (_uiState.value.activeCall != null) {
                delay(1000L)
                val state = _uiState.value
                val call = state.activeCall ?: break
                val nextSeconds = call.durationSeconds + 1

                if (nextSeconds % 60 == 0) {
                    val rate = call.callToken.ratePerMinuteCoins
                    if (call.callToken.isHostReceiving) {
                        val hostShare = (rate * 60) / 100
                        _uiState.update { s ->
                            val c = s.activeCall ?: return@update s
                            s.copy(
                                earnedCoins = s.earnedCoins + hostShare,
                                activeCall = c.copy(
                                    durationSeconds = nextSeconds,
                                    coinsEarnedThisCall = c.coinsEarnedThisCall + hostShare
                                )
                            )
                        }
                    } else {
                        val updatedBalance = (state.coinBalance - rate).coerceAtLeast(0)
                        _uiState.update { s ->
                            val c = s.activeCall ?: return@update s
                            s.copy(
                                coinBalance = updatedBalance,
                                activeCall = c.copy(
                                    durationSeconds = nextSeconds,
                                    coinsSpentThisCall = c.coinsSpentThisCall + rate
                                )
                            )
                        }
                        if (updatedBalance <= 0) {
                            endActiveCall(reason = "Call ended — coin balance exhausted")
                            break
                        }
                    }
                } else {
                    _uiState.update { s ->
                        val c = s.activeCall ?: return@update s
                        s.copy(activeCall = c.copy(durationSeconds = nextSeconds))
                    }
                }
            }
        }
    }

    fun toggleCallMute() {
        _uiState.update { state ->
            val call = state.activeCall ?: return@update state
            state.copy(activeCall = call.copy(isMuted = !call.isMuted))
        }
    }

    fun toggleCallSpeaker() {
        _uiState.update { state ->
            val call = state.activeCall ?: return@update state
            state.copy(activeCall = call.copy(isSpeakerOn = !call.isSpeakerOn))
        }
    }

    fun sendVirtualGift(gift: VirtualGift) {
        val state = _uiState.value
        val call = state.activeCall ?: return
        if (state.coinBalance < gift.coinPrice) {
            _uiState.update { it.copy(statusSnackbar = "Insufficient coins to send ${gift.name}") }
            return
        }
        val tx = WalletTransaction(
            id = "tx-gift-${UUID.randomUUID().toString().take(6)}",
            title = "Gift: ${gift.emoji} ${gift.name}",
            subtitle = "Sent to ${call.companion.nickname}",
            coinDelta = -gift.coinPrice,
            timestampLabel = "Just now"
        )
        _uiState.update { s ->
            val currentCall = s.activeCall ?: return@update s
            s.copy(
                coinBalance = (s.coinBalance - gift.coinPrice).coerceAtLeast(0),
                transactions = listOf(tx) + s.transactions,
                activeCall = currentCall.copy(activeGiftBanner = "${gift.emoji} Sent ${gift.name}!")
            )
        }
        giftBannerJob?.cancel()
        giftBannerJob = viewModelScope.launch {
            delay(3000L)
            _uiState.update { s ->
                val c = s.activeCall ?: return@update s
                s.copy(activeCall = c.copy(activeGiftBanner = null))
            }
        }
    }

    fun reportAndBlockActiveCompanion() {
        val companion = _uiState.value.activeCall?.companion ?: return
        _uiState.update { it.copy(blockedIds = it.blockedIds + companion.id) }
        endActiveCall(reason = "${companion.nickname} reported & blocked")
    }

    fun endActiveCall(reason: String? = null, silent: Boolean = false) {
        callTimerJob?.cancel()
        giftBannerJob?.cancel()
        val state = _uiState.value
        val call = state.activeCall ?: return
        val session = state.session

        if (session != null) {
            viewModelScope.launch {
                repository.endCall(session, call.callToken.callSessionId)
            }
        }

        val summaryTx = when {
            call.callToken.isHostReceiving && call.coinsEarnedThisCall > 0 -> WalletTransaction(
                id = "tx-earn-${UUID.randomUUID().toString().take(6)}",
                title = "Host Call Earnings",
                subtitle = "Call with ${call.companion.nickname} (60% creator share)",
                coinDelta = +call.coinsEarnedThisCall,
                timestampLabel = "Just now"
            )
            !call.callToken.isHostReceiving && call.coinsSpentThisCall > 0 -> WalletTransaction(
                id = "tx-call-${UUID.randomUUID().toString().take(6)}",
                title = "Voice Call · ${call.companion.nickname}",
                subtitle = "${call.durationSeconds / 60}m ${call.durationSeconds % 60}s connected",
                coinDelta = -call.coinsSpentThisCall,
                timestampLabel = "Just now"
            )
            else -> null
        }

        _uiState.update {
            it.copy(
                activeCall = null,
                transactions = if (summaryTx != null) listOf(summaryTx) + it.transactions else it.transactions,
                statusSnackbar = if (silent) null else (reason ?: "Voice call ended")
            )
        }
    }

    fun openRechargeSheet(requiredCoins: Int = 10) {
        _uiState.update { it.copy(rechargeRequiredCoins = requiredCoins) }
    }

    fun dismissRechargeSheet() {
        _uiState.update { it.copy(rechargeRequiredCoins = null) }
    }

    fun purchaseCoinPack(pack: CoinPackage) {
        val totalCoins = pack.coinAmount + pack.bonusCoins
        val currentSession = _uiState.value.session
        viewModelScope.launch {
            val remoteBalance = if (currentSession != null) {
                repository.purchaseCoinPack(currentSession, pack.productId)
            } else {
                null
            }
            val tx = WalletTransaction(
                id = "tx-pack-${UUID.randomUUID().toString().take(6)}",
                title = pack.title,
                subtitle = "Recharged ${pack.priceInrLabel} (+$totalCoins coins · Sandbox)",
                coinDelta = +totalCoins,
                timestampLabel = "Just now"
            )
            _uiState.update {
                it.copy(
                    coinBalance = remoteBalance ?: (it.coinBalance + totalCoins),
                    transactions = listOf(tx) + it.transactions,
                    rechargeRequiredCoins = null,
                    statusSnackbar = "Added $totalCoins coins to your wallet!"
                )
            }
        }
    }

    fun requestUpiPayout(upiId: String) {
        val earned = _uiState.value.earnedCoins
        if (upiId.isBlank() || !upiId.contains("@")) {
            _uiState.update { it.copy(statusSnackbar = "Enter a valid UPI ID (e.g. name@upi)") }
            return
        }
        if (earned < 100) {
            _uiState.update { it.copy(statusSnackbar = "Minimum 100 earned coins required for payout") }
            return
        }
        val tds = (earned * 1) / 100
        val netPayout = earned - tds
        val tx = WalletTransaction(
            id = "tx-upi-${UUID.randomUUID().toString().take(6)}",
            title = "UPI Payout Requested",
            subtitle = "$upiId · ₹$netPayout net (1% TDS)",
            coinDelta = -earned,
            timestampLabel = "Just now"
        )
        _uiState.update {
            it.copy(
                earnedCoins = 0,
                transactions = listOf(tx) + it.transactions,
                statusSnackbar = "Payout of ₹$netPayout queued to $upiId"
            )
        }
    }

    fun sendChatMessage(companion: ListenerCompanion, rawText: String) {
        val text = rawText.trim()
        if (text.isEmpty()) return
        val outgoing = ChatMessageItem(
            id = "msg-${UUID.randomUUID().toString().take(8)}",
            isFromMe = true,
            text = text,
            timeLabel = "Now"
        )
        _uiState.update { state ->
            val existing = state.chatsByCompanionId[companion.id].orEmpty()
            state.copy(
                chatsByCompanionId = state.chatsByCompanionId + (companion.id to (existing + outgoing))
            )
        }
        viewModelScope.launch {
            delay(1400L)
            val replies = listOf(
                "Haha I totally relate to that! Tell me more about how your day went.",
                "Love that vibe! Want to hop on a quick voice call to chat more?",
                "That sounds awesome — always great talking with you here!",
                "Ooh interesting! I was literally thinking about the exact same thing earlier."
            )
            val reply = ChatMessageItem(
                id = "msg-reply-${UUID.randomUUID().toString().take(8)}",
                isFromMe = false,
                text = replies[(text.length + companion.nickname.length) % replies.size],
                timeLabel = "Just now"
            )
            _uiState.update { state ->
                val existing = state.chatsByCompanionId[companion.id].orEmpty()
                state.copy(
                    chatsByCompanionId = state.chatsByCompanionId + (companion.id to (existing + reply))
                )
            }
        }
    }

    fun clearSnackbar() {
        _uiState.update { it.copy(statusSnackbar = null) }
    }
}
