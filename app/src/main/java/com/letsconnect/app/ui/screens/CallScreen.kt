package com.letsconnect.app.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.automirrored.rounded.VolumeOff
import androidx.compose.material.icons.automirrored.rounded.VolumeUp
import androidx.compose.material.icons.rounded.CallEnd
import androidx.compose.material.icons.rounded.CardGiftcard
import androidx.compose.material.icons.rounded.Mic
import androidx.compose.material.icons.rounded.MicOff
import androidx.compose.material.icons.rounded.MonetizationOn
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.letsconnect.app.R
import com.letsconnect.app.data.model.VirtualGift
import com.letsconnect.app.ui.theme.LetsConnectThemeExtras
import com.letsconnect.app.ui.theme.MonoFontFamily
import com.letsconnect.app.ui.theme.adaptiveMetrics
import com.letsconnect.app.ui.viewmodel.ActiveCallState
import java.util.Locale

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CallScreen(
    callState: ActiveCallState,
    coinBalance: Int,
    virtualGifts: List<VirtualGift>,
    onToggleMute: () -> Unit,
    onToggleSpeaker: () -> Unit,
    onSendGift: (VirtualGift) -> Unit,
    onReportAndBlock: () -> Unit,
    onEndCall: () -> Unit
) {
    BackHandler { onEndCall() }

    val colorScheme = MaterialTheme.colorScheme
    val extras = LetsConnectThemeExtras.colors
    var showGiftSheet by remember { mutableStateOf(false) }
    var showReportDialog by remember { mutableStateOf(false) }

    val pulseTransition = rememberInfiniteTransition(label = "call_pulse")
    val outerScale by pulseTransition.animateFloat(
        initialValue = 1.0f,
        targetValue = 1.18f,
        animationSpec = infiniteRepeatable(
            animation = tween(1400, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "outer_pulse"
    )
    val innerScale by pulseTransition.animateFloat(
        initialValue = 0.96f,
        targetValue = 1.1f,
        animationSpec = infiniteRepeatable(
            animation = tween(1100, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "inner_pulse"
    )

    val rate = callState.callToken.ratePerMinuteCoins.coerceAtLeast(1)
    val estimatedMinutesLeft = coinBalance / rate

    BoxWithConstraints(
        modifier = Modifier
            .fillMaxSize()
            .background(
                Brush.verticalGradient(
                    listOf(
                        colorScheme.background,
                        colorScheme.surface,
                        colorScheme.background
                    )
                )
            )
            .windowInsetsPadding(WindowInsets.safeDrawing)
    ) {
        val metrics = adaptiveMetrics()
        val pulseBoxSize: Dp = when {
            metrics.isShortHeight -> 148.dp
            metrics.maxHeight < 640.dp || metrics.isSmallPhone -> 172.dp
            else -> 210.dp
        }

        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(horizontal = metrics.horizontalPadding, vertical = 10.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            // Top bar
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .widthIn(max = 960.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                IconButton(
                    onClick = onEndCall,
                    modifier = Modifier.testTag("call_back_button")
                ) {
                    Icon(
                        imageVector = Icons.AutoMirrored.Rounded.ArrowBack,
                        contentDescription = "End and go back",
                        tint = colorScheme.onBackground
                    )
                }

                Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    if (!callState.callToken.isHostReceiving) {
                        IconButton(
                            onClick = { showGiftSheet = true },
                            modifier = Modifier.testTag("call_open_gifts_button")
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.CardGiftcard,
                                contentDescription = "Send virtual gift",
                                tint = extras.coinGold
                            )
                        }
                    }
                    IconButton(
                        onClick = { showReportDialog = true },
                        modifier = Modifier.testTag("call_report_button")
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.Shield,
                            contentDescription = "Report and block",
                            tint = extras.busyRed
                        )
                    }
                }
            }

            if (metrics.useHorizontalCallStage) {
                // Balanced Two-Pane Horizontal Call Stage (Phone Landscape & Tablets)
                Box(
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxWidth()
                        .verticalScroll(rememberScrollState()),
                    contentAlignment = Alignment.Center
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .widthIn(max = 900.dp)
                            .padding(vertical = 8.dp),
                        horizontalArrangement = Arrangement.spacedBy(28.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(
                            modifier = Modifier.weight(1f),
                            horizontalAlignment = Alignment.CenterHorizontally
                        ) {
                            PulsingCallerAvatar(
                                avatarRes = callState.companion.avatarRes,
                                nickname = callState.companion.nickname,
                                isConnected = callState.isConnected,
                                outerScale = outerScale,
                                innerScale = innerScale,
                                boxSize = pulseBoxSize
                            )
                            Spacer(modifier = Modifier.height(12.dp))
                            Text(
                                text = callState.companion.nickname,
                                style = MaterialTheme.typography.headlineSmall,
                                color = colorScheme.onBackground,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                                textAlign = TextAlign.Center
                            )
                            Spacer(modifier = Modifier.height(4.dp))
                            CallTimerText(callState = callState)
                        }

                        Column(
                            modifier = Modifier.weight(1f),
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.spacedBy(16.dp)
                        ) {
                            GiftCelebrationBanner(bannerText = callState.activeGiftBanner)
                            LiveCoinHud(
                                callState = callState,
                                coinBalance = coinBalance,
                                rate = rate,
                                estimatedMinutesLeft = estimatedMinutesLeft
                            )
                            CallControlsRow(
                                callState = callState,
                                onToggleMute = onToggleMute,
                                onEndCall = onEndCall,
                                onToggleSpeaker = onToggleSpeaker,
                                compact = metrics.isShortHeight
                            )
                        }
                    }
                }
            } else {
                // Responsive Portrait Call Layout (scrolls safely on ultra-short screens)
                Column(
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxWidth()
                        .widthIn(max = 520.dp)
                        .verticalScroll(rememberScrollState()),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.SpaceBetween
                ) {
                    Spacer(modifier = Modifier.height(12.dp))

                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        GiftCelebrationBanner(bannerText = callState.activeGiftBanner)

                        PulsingCallerAvatar(
                            avatarRes = callState.companion.avatarRes,
                            nickname = callState.companion.nickname,
                            isConnected = callState.isConnected,
                            outerScale = outerScale,
                            innerScale = innerScale,
                            boxSize = pulseBoxSize
                        )

                        Spacer(modifier = Modifier.height(if (metrics.isSmallPhone) 16.dp else 22.dp))

                        Text(
                            text = callState.companion.nickname,
                            style = MaterialTheme.typography.headlineMedium,
                            color = colorScheme.onBackground,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                            textAlign = TextAlign.Center
                        )

                        Spacer(modifier = Modifier.height(8.dp))

                        CallTimerText(callState = callState)

                        Spacer(modifier = Modifier.height(16.dp))

                        LiveCoinHud(
                            callState = callState,
                            coinBalance = coinBalance,
                            rate = rate,
                            estimatedMinutesLeft = estimatedMinutesLeft
                        )
                    }

                    CallControlsRow(
                        callState = callState,
                        onToggleMute = onToggleMute,
                        onEndCall = onEndCall,
                        onToggleSpeaker = onToggleSpeaker,
                        compact = metrics.isSmallPhone,
                        modifier = Modifier.padding(vertical = 20.dp)
                    )
                }
            }
        }
    }

    if (showGiftSheet) {
        ModalBottomSheet(
            onDismissRequest = { showGiftSheet = false },
            containerColor = colorScheme.surface
        ) {
            Box(
                modifier = Modifier.fillMaxWidth(),
                contentAlignment = Alignment.Center
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .widthIn(max = 560.dp)
                        .navigationBarsPadding()
                        .padding(horizontal = 20.dp, vertical = 14.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = "Send Virtual Gift",
                            style = MaterialTheme.typography.titleLarge,
                            color = colorScheme.onSurface,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                            modifier = Modifier.weight(1f)
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = "Balance: $coinBalance Coins",
                            style = MaterialTheme.typography.labelLarge,
                            color = extras.coinGold,
                            maxLines = 1
                        )
                    }
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = "Express appreciation to ${callState.companion.nickname} in real time.",
                        style = MaterialTheme.typography.bodySmall,
                        color = colorScheme.onSurfaceVariant
                    )
                    Spacer(modifier = Modifier.height(18.dp))
                    LazyRow(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                        contentPadding = PaddingValues(horizontal = 2.dp)
                    ) {
                        items(virtualGifts, key = { it.id }) { gift ->
                            Column(
                                horizontalAlignment = Alignment.CenterHorizontally,
                                modifier = Modifier
                                    .widthIn(min = 70.dp)
                                    .clip(RoundedCornerShape(14.dp))
                                    .clickable {
                                        onSendGift(gift)
                                        showGiftSheet = false
                                    }
                                    .padding(horizontal = 6.dp, vertical = 6.dp)
                                    .testTag("send_gift_${gift.id}")
                            ) {
                                Surface(
                                    shape = CircleShape,
                                    color = colorScheme.surfaceVariant,
                                    border = BorderStroke(1.dp, colorScheme.primary.copy(alpha = 0.45f)),
                                    modifier = Modifier.size(54.dp)
                                ) {
                                    Box(contentAlignment = Alignment.Center) {
                                        Text(text = gift.emoji, fontSize = 24.sp)
                                    }
                                }
                                Spacer(modifier = Modifier.height(6.dp))
                                Text(
                                    text = gift.name,
                                    style = MaterialTheme.typography.labelSmall,
                                    color = colorScheme.onSurface,
                                    maxLines = 1
                                )
                                Text(
                                    text = "${gift.coinPrice}c",
                                    style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
                                    color = extras.coinGold
                                )
                            }
                        }
                    }
                    Spacer(modifier = Modifier.height(16.dp))
                }
            }
        }
    }

    if (showReportDialog) {
        AlertDialog(
            onDismissRequest = { showReportDialog = false },
            containerColor = colorScheme.surface,
            title = { Text(stringResource(id = R.string.report_block_title)) },
            text = { Text(stringResource(id = R.string.report_block_body)) },
            confirmButton = {
                Button(
                    onClick = {
                        showReportDialog = false
                        onReportAndBlock()
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = extras.busyRed)
                ) {
                    Text("Report & Hang Up")
                }
            },
            dismissButton = {
                TextButton(onClick = { showReportDialog = false }) {
                    Text("Cancel")
                }
            }
        )
    }
}

@Composable
private fun PulsingCallerAvatar(
    avatarRes: Int,
    nickname: String,
    isConnected: Boolean,
    outerScale: Float,
    innerScale: Float,
    boxSize: Dp
) {
    val colorScheme = MaterialTheme.colorScheme
    val outerSize = boxSize * 0.90f
    val innerSize = boxSize * 0.72f
    val avatarSize = boxSize * 0.56f

    Box(
        contentAlignment = Alignment.Center,
        modifier = Modifier.size(boxSize)
    ) {
        Box(
            modifier = Modifier
                .size(outerSize)
                .scale(if (isConnected) outerScale else 1f)
                .clip(CircleShape)
                .background(
                    colorScheme.secondary.copy(alpha = if (isConnected) 0.14f else 0.06f)
                )
        )
        Box(
            modifier = Modifier
                .size(innerSize)
                .scale(if (isConnected) innerScale else 1f)
                .clip(CircleShape)
                .background(
                    colorScheme.primary.copy(alpha = if (isConnected) 0.24f else 0.12f)
                )
        )
        Image(
            painter = painterResource(id = avatarRes),
            contentDescription = nickname,
            modifier = Modifier
                .size(avatarSize)
                .clip(CircleShape)
                .border(
                    3.dp,
                    Brush.linearGradient(listOf(colorScheme.primary, colorScheme.tertiary, colorScheme.secondary)),
                    CircleShape
                ),
            contentScale = ContentScale.Crop
        )
    }
}

@Composable
private fun CallTimerText(callState: ActiveCallState) {
    val colorScheme = MaterialTheme.colorScheme
    Text(
        text = if (callState.isConnected) {
            formatDuration(callState.durationSeconds)
        } else {
            "Connecting secure audio..."
        },
        style = if (callState.isConnected) {
            MaterialTheme.typography.titleLarge.copy(fontFamily = MonoFontFamily)
        } else {
            MaterialTheme.typography.titleMedium
        },
        color = if (callState.isConnected) colorScheme.secondary else colorScheme.onSurfaceVariant,
        textAlign = TextAlign.Center
    )
}

@Composable
private fun GiftCelebrationBanner(bannerText: String?) {
    val colorScheme = MaterialTheme.colorScheme
    AnimatedVisibility(
        visible = bannerText != null,
        enter = fadeIn() + scaleIn(),
        exit = fadeOut() + scaleOut()
    ) {
        Surface(
            shape = RoundedCornerShape(24.dp),
            color = colorScheme.primary,
            shadowElevation = 10.dp,
            modifier = Modifier.padding(bottom = 14.dp)
        ) {
            Text(
                text = bannerText.orEmpty(),
                style = MaterialTheme.typography.titleMedium,
                color = colorScheme.onPrimary,
                textAlign = TextAlign.Center,
                modifier = Modifier.padding(horizontal = 20.dp, vertical = 10.dp)
            )
        }
    }
}

@Composable
private fun LiveCoinHud(
    callState: ActiveCallState,
    coinBalance: Int,
    rate: Int,
    estimatedMinutesLeft: Int
) {
    val colorScheme = MaterialTheme.colorScheme
    val extras = LetsConnectThemeExtras.colors
    Surface(
        shape = RoundedCornerShape(24.dp),
        color = colorScheme.surface,
        border = BorderStroke(1.dp, extras.coinGold.copy(alpha = 0.45f))
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 16.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Icon(
                imageVector = Icons.Rounded.MonetizationOn,
                contentDescription = null,
                tint = extras.coinGold,
                modifier = Modifier.size(18.dp)
            )
            Spacer(modifier = Modifier.width(8.dp))
            Text(
                text = if (callState.callToken.isHostReceiving) {
                    "Earning +${(rate * 60) / 100} coins/min · Earned ${callState.coinsEarnedThisCall}"
                } else {
                    "$coinBalance Coins (~$estimatedMinutesLeft mins remaining)"
                },
                style = MaterialTheme.typography.labelLarge,
                color = colorScheme.onSurface
            )
        }
    }
}

@Composable
private fun CallControlsRow(
    callState: ActiveCallState,
    onToggleMute: () -> Unit,
    onEndCall: () -> Unit,
    onToggleSpeaker: () -> Unit,
    compact: Boolean,
    modifier: Modifier = Modifier
) {
    val colorScheme = MaterialTheme.colorScheme
    val extras = LetsConnectThemeExtras.colors
    val endSize = if (compact) 64.dp else 72.dp
    val sideSize = if (compact) 52.dp else 56.dp

    Row(
        modifier = modifier
            .fillMaxWidth()
            .widthIn(max = 380.dp),
        horizontalArrangement = Arrangement.SpaceEvenly,
        verticalAlignment = Alignment.CenterVertically
    ) {
        CallControlCircle(
            icon = if (callState.isMuted) Icons.Rounded.MicOff else Icons.Rounded.Mic,
            label = if (callState.isMuted) "Unmute" else "Mute",
            isActive = callState.isMuted,
            size = sideSize,
            testTag = "call_mute_button",
            onClick = onToggleMute
        )

        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Surface(
                onClick = onEndCall,
                shape = CircleShape,
                color = extras.busyRed,
                shadowElevation = 12.dp,
                modifier = Modifier
                    .size(endSize)
                    .testTag("call_end_button")
            ) {
                Box(contentAlignment = Alignment.Center) {
                    Icon(
                        imageVector = Icons.Rounded.CallEnd,
                        contentDescription = "End call",
                        tint = colorScheme.onError,
                        modifier = Modifier.size(if (compact) 28.dp else 34.dp)
                    )
                }
            }
            Spacer(modifier = Modifier.height(8.dp))
            Text(
                text = "End Call",
                style = MaterialTheme.typography.labelMedium,
                color = colorScheme.onSurfaceVariant
            )
        }

        CallControlCircle(
            icon = if (callState.isSpeakerOn) Icons.AutoMirrored.Rounded.VolumeUp else Icons.AutoMirrored.Rounded.VolumeOff,
            label = "Speaker",
            isActive = callState.isSpeakerOn,
            size = sideSize,
            testTag = "call_speaker_button",
            onClick = onToggleSpeaker
        )
    }
}

@Composable
private fun CallControlCircle(
    icon: ImageVector,
    label: String,
    isActive: Boolean,
    size: Dp,
    testTag: String,
    onClick: () -> Unit
) {
    val colorScheme = MaterialTheme.colorScheme
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Surface(
            onClick = onClick,
            shape = CircleShape,
            color = if (isActive) colorScheme.primary else colorScheme.surfaceVariant,
            modifier = Modifier
                .size(size)
                .testTag(testTag)
        ) {
            Box(contentAlignment = Alignment.Center) {
                Icon(
                    imageVector = icon,
                    contentDescription = label,
                    tint = colorScheme.onSurface,
                    modifier = Modifier.size(24.dp)
                )
            }
        }
        Spacer(modifier = Modifier.height(8.dp))
        Text(
            text = label,
            style = MaterialTheme.typography.labelMedium,
            color = colorScheme.onSurfaceVariant
        )
    }
}

private fun formatDuration(totalSeconds: Int): String {
    val mins = totalSeconds / 60
    val secs = totalSeconds % 60
    return String.format(Locale.US, "%02d:%02d", mins, secs)
}
