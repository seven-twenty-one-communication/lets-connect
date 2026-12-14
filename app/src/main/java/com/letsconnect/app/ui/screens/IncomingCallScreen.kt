package com.letsconnect.app.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Call
import androidx.compose.material.icons.rounded.CallEnd
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.letsconnect.app.data.model.IncomingCallOffer
import com.letsconnect.app.ui.theme.LetsConnectThemeExtras
import com.letsconnect.app.ui.theme.MonoFontFamily
import com.letsconnect.app.ui.theme.adaptiveMetrics

@Composable
fun IncomingCallScreen(
    offer: IncomingCallOffer,
    onAccept: () -> Unit,
    onDecline: () -> Unit
) {
    BackHandler { onDecline() }

    val colorScheme = MaterialTheme.colorScheme
    val extras = LetsConnectThemeExtras.colors
    val pulse = rememberInfiniteTransition(label = "incoming_pulse")
    val ringScale by pulse.animateFloat(
        initialValue = 1.0f,
        targetValue = 1.2f,
        animationSpec = infiniteRepeatable(
            animation = tween(1200, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "incoming_ring_scale"
    )

    BoxWithConstraints(
        modifier = Modifier
            .fillMaxSize()
            .background(
                Brush.verticalGradient(
                    listOf(colorScheme.background, colorScheme.surface, colorScheme.background)
                )
            )
            .windowInsetsPadding(WindowInsets.safeDrawing),
        contentAlignment = Alignment.Center
    ) {
        val metrics = adaptiveMetrics()
        val pulseBoxSize: Dp = when {
            metrics.isShortHeight -> 144.dp
            metrics.maxHeight < 640.dp || metrics.isSmallPhone -> 168.dp
            else -> 200.dp
        }

        if (metrics.useHorizontalCallStage) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .verticalScroll(rememberScrollState())
                    .padding(horizontal = metrics.horizontalPadding, vertical = 16.dp),
                contentAlignment = Alignment.Center
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .widthIn(max = 860.dp),
                    horizontalArrangement = Arrangement.spacedBy(28.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(
                        modifier = Modifier.weight(1f),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        IncomingCategoryPill(categoryName = offer.categoryName)
                        Spacer(modifier = Modifier.height(14.dp))
                        IncomingAvatarRings(
                            avatarRes = offer.callerAvatarRes,
                            callerNickname = offer.callerNickname,
                            ringScale = ringScale,
                            boxSize = pulseBoxSize
                        )
                    }

                    Column(
                        modifier = Modifier.weight(1f),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        IncomingCallerDetails(offer = offer)
                        Spacer(modifier = Modifier.height(8.dp))
                        IncomingActionsRow(
                            onDecline = onDecline,
                            onAccept = onAccept,
                            compact = metrics.isShortHeight
                        )
                    }
                }
            }
        } else {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .widthIn(max = 520.dp)
                    .verticalScroll(rememberScrollState())
                    .padding(horizontal = metrics.horizontalPadding, vertical = 24.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.SpaceBetween
            ) {
                Spacer(modifier = Modifier.height(8.dp))

                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    IncomingCategoryPill(categoryName = offer.categoryName)
                    Spacer(modifier = Modifier.height(if (metrics.isSmallPhone) 20.dp else 28.dp))
                    IncomingAvatarRings(
                        avatarRes = offer.callerAvatarRes,
                        callerNickname = offer.callerNickname,
                        ringScale = ringScale,
                        boxSize = pulseBoxSize
                    )
                    Spacer(modifier = Modifier.height(20.dp))
                    IncomingCallerDetails(offer = offer)
                }

                IncomingActionsRow(
                    onDecline = onDecline,
                    onAccept = onAccept,
                    compact = metrics.isSmallPhone,
                    modifier = Modifier.padding(vertical = 20.dp)
                )
            }
        }
    }
}

@Composable
private fun IncomingCategoryPill(categoryName: String) {
    val colorScheme = MaterialTheme.colorScheme
    Surface(
        shape = RoundedCornerShape(50),
        color = colorScheme.secondaryContainer,
        border = BorderStroke(1.dp, colorScheme.secondary.copy(alpha = 0.6f))
    ) {
        Text(
            text = categoryName,
            style = MaterialTheme.typography.labelLarge,
            color = colorScheme.onSecondaryContainer,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
            modifier = Modifier.padding(horizontal = 18.dp, vertical = 7.dp)
        )
    }
}

@Composable
private fun IncomingAvatarRings(
    avatarRes: Int,
    callerNickname: String,
    ringScale: Float,
    boxSize: Dp
) {
    val colorScheme = MaterialTheme.colorScheme
    val extras = LetsConnectThemeExtras.colors
    Box(
        contentAlignment = Alignment.Center,
        modifier = Modifier.size(boxSize)
    ) {
        Box(
            modifier = Modifier
                .size(boxSize * 0.92f)
                .scale(ringScale)
                .clip(CircleShape)
                .background(colorScheme.secondary.copy(alpha = 0.15f))
        )
        Box(
            modifier = Modifier
                .size(boxSize * 0.74f)
                .clip(CircleShape)
                .background(colorScheme.primary.copy(alpha = 0.24f))
        )
        Image(
            painter = painterResource(id = avatarRes),
            contentDescription = callerNickname,
            modifier = Modifier
                .size(boxSize * 0.57f)
                .clip(CircleShape)
                .border(3.dp, extras.onlineGreen, CircleShape),
            contentScale = ContentScale.Crop
        )
    }
}

@Composable
private fun IncomingCallerDetails(offer: IncomingCallOffer) {
    val colorScheme = MaterialTheme.colorScheme
    val extras = LetsConnectThemeExtras.colors
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(
            text = offer.callerNickname,
            style = MaterialTheme.typography.headlineMedium,
            color = colorScheme.onBackground,
            textAlign = TextAlign.Center,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis
        )
        Spacer(modifier = Modifier.height(8.dp))
        Text(
            text = "Earn +${(offer.ratePerMinuteCoins * 60) / 100} Coins / min",
            style = MaterialTheme.typography.titleMedium.copy(
                fontFamily = MonoFontFamily,
                fontWeight = FontWeight.Bold
            ),
            color = extras.coinGold,
            textAlign = TextAlign.Center
        )
        Spacer(modifier = Modifier.height(6.dp))
        Text(
            text = "Incoming Audio Call...",
            style = MaterialTheme.typography.bodyMedium,
            color = colorScheme.onSurfaceVariant,
            textAlign = TextAlign.Center
        )
    }
}

@Composable
private fun IncomingActionsRow(
    onDecline: () -> Unit,
    onAccept: () -> Unit,
    compact: Boolean,
    modifier: Modifier = Modifier
) {
    val colorScheme = MaterialTheme.colorScheme
    val extras = LetsConnectThemeExtras.colors
    val btnSize = if (compact) 64.dp else 70.dp

    Row(
        modifier = modifier
            .fillMaxWidth()
            .widthIn(max = 320.dp),
        horizontalArrangement = Arrangement.SpaceEvenly
    ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Surface(
                onClick = onDecline,
                shape = CircleShape,
                color = extras.busyRed,
                shadowElevation = 10.dp,
                modifier = Modifier
                    .size(btnSize)
                    .testTag("incoming_decline_button")
            ) {
                Box(contentAlignment = Alignment.Center) {
                    Icon(
                        imageVector = Icons.Rounded.CallEnd,
                        contentDescription = "Decline call",
                        tint = colorScheme.onError,
                        modifier = Modifier.size(if (compact) 28.dp else 32.dp)
                    )
                }
            }
            Spacer(modifier = Modifier.height(10.dp))
            Text(
                text = "Decline",
                style = MaterialTheme.typography.labelLarge,
                color = colorScheme.onSurfaceVariant
            )
        }

        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Surface(
                onClick = onAccept,
                shape = CircleShape,
                color = extras.onlineGreen,
                shadowElevation = 10.dp,
                modifier = Modifier
                    .size(btnSize)
                    .testTag("incoming_accept_button")
            ) {
                Box(contentAlignment = Alignment.Center) {
                    Icon(
                        imageVector = Icons.Rounded.Call,
                        contentDescription = "Accept call",
                        tint = colorScheme.onPrimary,
                        modifier = Modifier.size(if (compact) 28.dp else 32.dp)
                    )
                }
            }
            Spacer(modifier = Modifier.height(10.dp))
            Text(
                text = "Accept",
                style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold),
                color = extras.onlineGreen
            )
        }
    }
}
