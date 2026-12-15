package com.letsconnect.app.ui.screens

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.ChatBubbleOutline
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Bolt
import androidx.compose.material.icons.rounded.Call
import androidx.compose.material.icons.rounded.MonetizationOn
import androidx.compose.material.icons.rounded.People
import androidx.compose.material.icons.rounded.PhoneCallback
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Star
import androidx.compose.material.icons.rounded.Stop
import androidx.compose.material.icons.rounded.SwapHoriz
import androidx.compose.material.icons.rounded.Translate
import androidx.compose.material.icons.rounded.Verified
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.letsconnect.app.R
import com.letsconnect.app.data.model.HostApplicationStatus
import com.letsconnect.app.data.model.ListenerCompanion
import com.letsconnect.app.data.model.UserRole
import com.letsconnect.app.ui.theme.LetsConnectThemeExtras
import com.letsconnect.app.ui.theme.MonoFontFamily
import com.letsconnect.app.ui.theme.adaptiveMetrics
import com.letsconnect.app.ui.viewmodel.LetsConnectUiState
import kotlin.math.abs
import kotlin.math.sin

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun DiscoverScreen(
    uiState: LetsConnectUiState,
    onSelectCategory: (Int?) -> Unit,
    onSelectLanguage: (String) -> Unit,
    onToggleVoiceIntro: (ListenerCompanion) -> Unit,
    onOpenChat: (ListenerCompanion) -> Unit,
    onCallCompanion: (ListenerCompanion) -> Unit,
    onOpenRecharge: () -> Unit,
    onOpenHostPortal: () -> Unit,
    onSimulateIncomingCall: () -> Unit,
    modifier: Modifier = Modifier
) {
    val colorScheme = MaterialTheme.colorScheme
    val extras = LetsConnectThemeExtras.colors
    val role = uiState.session?.role ?: UserRole.CALLER
    val hostStatus = uiState.session?.hostStatus ?: HostApplicationStatus.NOT_APPLIED

    val filteredCompanions = remember(
        uiState.companions,
        uiState.blockedIds,
        uiState.selectedCategoryId,
        uiState.selectedLanguage
    ) {
        uiState.companions.filter { companion ->
            companion.id !in uiState.blockedIds &&
                (uiState.selectedCategoryId == null || uiState.selectedCategoryId in companion.categoryIds) &&
                (uiState.selectedLanguage == "All" || companion.languages.any {
                    it.equals(uiState.selectedLanguage, ignoreCase = true)
                })
        }
    }

    val quickConnectCandidate = remember(filteredCompanions, uiState.companions, uiState.blockedIds) {
        filteredCompanions.firstOrNull { it.isOnline && !it.isOnCall }
            ?: uiState.companions.firstOrNull {
                it.id !in uiState.blockedIds && it.isOnline && !it.isOnCall
            }
    }

    BoxWithConstraints(
        modifier = modifier
            .fillMaxSize()
            .background(colorScheme.background)
            .drawBehind {
                val baseRadius = size.minDimension
                drawCircle(
                    brush = Brush.radialGradient(
                        colors = listOf(
                            colorScheme.primary.copy(alpha = 0.22f),
                            colorScheme.tertiary.copy(alpha = 0.08f),
                            Color.Transparent
                        ),
                        center = Offset(size.width * 0.18f, 0f),
                        radius = baseRadius * 0.85f
                    ),
                    radius = baseRadius * 0.85f,
                    center = Offset(size.width * 0.18f, 0f)
                )
                drawCircle(
                    brush = Brush.radialGradient(
                        colors = listOf(
                            colorScheme.secondary.copy(alpha = 0.12f),
                            Color.Transparent
                        ),
                        center = Offset(size.width * 0.92f, size.height * 0.14f),
                        radius = baseRadius * 0.55f
                    ),
                    radius = baseRadius * 0.55f,
                    center = Offset(size.width * 0.92f, size.height * 0.14f)
                )
            },
        contentAlignment = Alignment.TopCenter
    ) {
        val metrics = adaptiveMetrics()
        val companionRows = remember(filteredCompanions, metrics.gridColumns) {
            filteredCompanions.chunked(metrics.gridColumns)
        }

        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .widthIn(max = metrics.gridMaxWidth),
            contentPadding = PaddingValues(
                horizontal = metrics.horizontalPadding,
                vertical = metrics.verticalPadding
            ),
            verticalArrangement = Arrangement.spacedBy(metrics.sectionSpacing)
        ) {
            // Top Greeting Bar (protected against small-phone overlap)
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier.weight(1f)
                    ) {
                        Box(
                            modifier = Modifier
                                .size(if (metrics.isSmallPhone) 38.dp else 44.dp)
                                .clip(CircleShape)
                                .border(
                                    width = 2.dp,
                                    brush = Brush.linearGradient(
                                        listOf(colorScheme.primary, colorScheme.tertiary, colorScheme.secondary)
                                    ),
                                    shape = CircleShape
                                )
                        ) {
                            Image(
                                painter = painterResource(id = R.drawable.ic_letsconnect_logo_1797259780292),
                                contentDescription = "Profile avatar",
                                contentScale = ContentScale.Crop,
                                modifier = Modifier.fillMaxSize()
                            )
                        }
                        Spacer(modifier = Modifier.width(if (metrics.isSmallPhone) 8.dp else 10.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = "LetsConnect",
                                style = (if (metrics.isSmallPhone) {
                                    MaterialTheme.typography.titleMedium
                                } else {
                                    MaterialTheme.typography.titleLarge
                                }).copy(fontWeight = FontWeight.Bold),
                                color = colorScheme.onBackground,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Surface(
                                onClick = onOpenHostPortal,
                                shape = RoundedCornerShape(50),
                                color = when (hostStatus) {
                                    HostApplicationStatus.APPROVED -> extras.onlineGreenContainer
                                    HostApplicationStatus.PENDING_REVIEW -> extras.coinGold.copy(alpha = 0.22f)
                                    HostApplicationStatus.NOT_APPLIED -> colorScheme.secondaryContainer
                                },
                                modifier = Modifier.testTag("role_toggle_chip")
                            ) {
                                Row(
                                    modifier = Modifier.padding(horizontal = 9.dp, vertical = 4.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Icon(
                                        imageVector = Icons.Rounded.SwapHoriz,
                                        contentDescription = "Open Host Portal",
                                        tint = when (hostStatus) {
                                            HostApplicationStatus.APPROVED -> extras.onlineGreen
                                            HostApplicationStatus.PENDING_REVIEW -> extras.coinGold
                                            HostApplicationStatus.NOT_APPLIED -> colorScheme.secondary
                                        },
                                        modifier = Modifier.size(13.dp)
                                    )
                                    Spacer(modifier = Modifier.width(4.dp))
                                    Text(
                                        text = when (hostStatus) {
                                            HostApplicationStatus.APPROVED -> "Host Portal · Active"
                                            HostApplicationStatus.PENDING_REVIEW -> "Host · Under Review"
                                            HostApplicationStatus.NOT_APPLIED -> "Become a Host →"
                                        },
                                        style = MaterialTheme.typography.labelSmall,
                                        color = when (hostStatus) {
                                            HostApplicationStatus.APPROVED -> extras.onOnlineGreenContainer
                                            HostApplicationStatus.PENDING_REVIEW -> extras.coinGold
                                            HostApplicationStatus.NOT_APPLIED -> colorScheme.onSecondaryContainer
                                        },
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                }
                            }
                        }
                    }

                    // Warm Amber Coin Capsule
                    Surface(
                        onClick = onOpenRecharge,
                        shape = RoundedCornerShape(50),
                        color = colorScheme.surface,
                        border = BorderStroke(1.2.dp, extras.coinGold.copy(alpha = 0.65f)),
                        modifier = Modifier.testTag("wallet_balance_pill")
                    ) {
                        Row(
                            modifier = Modifier.padding(start = 10.dp, end = 6.dp, top = 7.dp, bottom = 7.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.MonetizationOn,
                                contentDescription = "Coin balance",
                                tint = extras.coinGold,
                                modifier = Modifier.size(18.dp)
                            )
                            Spacer(modifier = Modifier.width(5.dp))
                            Text(
                                text = "${uiState.coinBalance}",
                                style = MaterialTheme.typography.titleSmall.copy(
                                    fontFamily = MonoFontFamily,
                                    fontWeight = FontWeight.Bold
                                ),
                                color = colorScheme.onSurface,
                                maxLines = 1
                            )
                            Spacer(modifier = Modifier.width(6.dp))
                            Box(
                                modifier = Modifier
                                    .size(22.dp)
                                    .clip(CircleShape)
                                    .background(extras.coinGold),
                                contentAlignment = Alignment.Center
                            ) {
                                Icon(
                                    imageVector = Icons.Rounded.Add,
                                    contentDescription = "Add coins",
                                    tint = extras.onCoinGold,
                                    modifier = Modifier.size(15.dp)
                                )
                            }
                        }
                    }
                }
            }

            // Host Dashboard Active Strip (if in Host mode)
            if (role == UserRole.LISTENER) {
                item {
                    Surface(
                        shape = RoundedCornerShape(20.dp),
                        color = colorScheme.primaryContainer.copy(alpha = 0.28f),
                        border = BorderStroke(1.dp, colorScheme.primary.copy(alpha = 0.6f))
                    ) {
                        FlowRow(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(horizontal = 16.dp, vertical = 14.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Column(modifier = Modifier.widthIn(min = 180.dp)) {
                                Text(
                                    text = "You're Online as a Host",
                                    style = MaterialTheme.typography.titleSmall,
                                    color = colorScheme.onSurface
                                )
                                Text(
                                    text = "${uiState.session?.hostRatePerMin ?: 12} coins/min · ${uiState.session?.hostPayoutPercent ?: 60}% creator share",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = colorScheme.onSurfaceVariant
                                )
                            }
                            Button(
                                onClick = onSimulateIncomingCall,
                                shape = RoundedCornerShape(16.dp),
                                contentPadding = PaddingValues(horizontal = 14.dp, vertical = 10.dp),
                                modifier = Modifier.testTag("simulate_incoming_call_button")
                            ) {
                                Icon(
                                    imageVector = Icons.Rounded.PhoneCallback,
                                    contentDescription = null,
                                    modifier = Modifier.size(16.dp)
                                )
                                Spacer(modifier = Modifier.width(6.dp))
                                Text("Test Call", style = MaterialTheme.typography.labelMedium)
                            }
                        }
                    }
                }
            }

            // Spotlight Instant-Connect Hero Banner
            item {
                InstantConnectHeroCard(
                    availableCount = uiState.companions.count { it.isOnline && !it.isOnCall && it.id !in uiState.blockedIds },
                    onQuickConnect = {
                        quickConnectCandidate?.let(onCallCompanion)
                    }
                )
            }

            // Topics & Languages Discovery Filters
            item {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = stringResource(id = R.string.discover_topics_title),
                            style = MaterialTheme.typography.titleLarge,
                            color = colorScheme.onBackground,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                            modifier = Modifier.weight(1f)
                        )
                        if (uiState.selectedCategoryId != null || uiState.selectedLanguage != "All") {
                            Text(
                                text = "Reset",
                                style = MaterialTheme.typography.labelMedium,
                                color = colorScheme.secondary,
                                modifier = Modifier
                                    .clickable {
                                        onSelectCategory(null)
                                        onSelectLanguage("All")
                                    }
                                    .padding(horizontal = 8.dp, vertical = 6.dp)
                            )
                        }
                    }

                    // Emoji Topic Pills
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        item {
                            TopicPill(
                                emoji = "✨",
                                label = "All Topics",
                                selected = uiState.selectedCategoryId == null,
                                testTag = "category_chip_all",
                                onClick = { onSelectCategory(null) }
                            )
                        }
                        items(uiState.categories, key = { it.id }) { category ->
                            TopicPill(
                                emoji = category.emoji,
                                label = category.name,
                                selected = uiState.selectedCategoryId == category.id,
                                testTag = "category_chip_${category.id}",
                                onClick = { onSelectCategory(category.id) }
                            )
                        }
                    }

                    // Sleek Language Strip
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            color = colorScheme.surfaceVariant,
                            border = BorderStroke(1.dp, colorScheme.outlineVariant),
                            modifier = Modifier.padding(end = 8.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.Translate,
                                contentDescription = "Filter by language",
                                tint = colorScheme.secondary,
                                modifier = Modifier
                                    .padding(8.dp)
                                    .size(16.dp)
                            )
                        }
                        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            items(uiState.languages) { lang ->
                                val selected = uiState.selectedLanguage == lang
                                Surface(
                                    onClick = { onSelectLanguage(lang) },
                                    shape = RoundedCornerShape(50),
                                    color = if (selected) {
                                        colorScheme.secondaryContainer
                                    } else {
                                        colorScheme.surfaceVariant
                                    },
                                    border = BorderStroke(
                                        1.dp,
                                        if (selected) colorScheme.secondary else colorScheme.outlineVariant
                                    ),
                                    modifier = Modifier.testTag("language_chip_${lang.lowercase()}")
                                ) {
                                    Text(
                                        text = lang,
                                        style = MaterialTheme.typography.labelMedium,
                                        color = if (selected) colorScheme.onSecondaryContainer else colorScheme.onSurfaceVariant,
                                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 8.dp)
                                    )
                                }
                            }
                        }
                    }
                }
            }

            // Section Header
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = stringResource(id = R.string.discover_friends_title),
                        style = MaterialTheme.typography.titleLarge,
                        color = colorScheme.onBackground,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        modifier = Modifier.weight(1f)
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Surface(
                        shape = RoundedCornerShape(50),
                        color = extras.onlineGreen.copy(alpha = 0.14f)
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(7.dp)
                                    .clip(CircleShape)
                                    .background(extras.onlineGreen)
                            )
                            Spacer(modifier = Modifier.width(6.dp))
                            Text(
                                text = "${filteredCompanions.count { it.isOnline }} Online",
                                style = MaterialTheme.typography.labelSmall,
                                color = extras.onlineGreen
                            )
                        }
                    }
                }
            }

            if (filteredCompanions.isEmpty()) {
                item {
                    Card(
                        shape = RoundedCornerShape(22.dp),
                        colors = CardDefaults.cardColors(containerColor = colorScheme.surface),
                        border = BorderStroke(1.dp, colorScheme.outline.copy(alpha = 0.35f))
                    ) {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(28.dp),
                            horizontalAlignment = Alignment.CenterHorizontally
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.People,
                                contentDescription = null,
                                tint = colorScheme.tertiary,
                                modifier = Modifier.size(40.dp)
                            )
                            Spacer(modifier = Modifier.height(10.dp))
                            Text(
                                text = "No companions match these filters",
                                style = MaterialTheme.typography.titleMedium,
                                color = colorScheme.onSurface
                            )
                            Spacer(modifier = Modifier.height(4.dp))
                            Text(
                                text = "Try switching back to All Topics or All Languages.",
                                style = MaterialTheme.typography.bodySmall,
                                color = colorScheme.onSurfaceVariant
                            )
                        }
                    }
                }
            } else if (metrics.gridColumns == 1) {
                items(filteredCompanions, key = { it.id }) { companion ->
                    EditorialCompanionCard(
                        companion = companion,
                        isPlayingVoice = uiState.playingVoiceIntroId == companion.id,
                        onToggleVoiceIntro = { onToggleVoiceIntro(companion) },
                        onOpenChat = { onOpenChat(companion) },
                        onCallNow = { onCallCompanion(companion) }
                    )
                }
            } else {
                // Tablet / Foldable Responsive Multi-Column Grid
                items(companionRows, key = { row -> row.joinToString("_") { it.id } }) { rowItems ->
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(14.dp)
                    ) {
                        rowItems.forEach { companion ->
                            Box(modifier = Modifier.weight(1f)) {
                                EditorialCompanionCard(
                                    companion = companion,
                                    isPlayingVoice = uiState.playingVoiceIntroId == companion.id,
                                    onToggleVoiceIntro = { onToggleVoiceIntro(companion) },
                                    onOpenChat = { onOpenChat(companion) },
                                    onCallNow = { onCallCompanion(companion) }
                                )
                            }
                        }
                        repeat(metrics.gridColumns - rowItems.size) {
                            Spacer(modifier = Modifier.weight(1f))
                        }
                    }
                }
            }

            item { Spacer(modifier = Modifier.height(18.dp)) }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun InstantConnectHeroCard(
    availableCount: Int,
    onQuickConnect: () -> Unit
) {
    val colorScheme = MaterialTheme.colorScheme
    val extras = LetsConnectThemeExtras.colors

    val heroBrush = Brush.horizontalGradient(
        colors = listOf(
            colorScheme.primary,
            colorScheme.tertiary,
            colorScheme.secondaryContainer
        )
    )

    Surface(
        shape = RoundedCornerShape(24.dp),
        border = BorderStroke(1.dp, colorScheme.outlineVariant.copy(alpha = 0.65f)),
        shadowElevation = 10.dp,
        modifier = Modifier.fillMaxWidth()
    ) {
        BoxWithConstraints(
            modifier = Modifier
                .fillMaxWidth()
                .background(heroBrush)
                .padding(16.dp)
        ) {
            val narrowHero = maxWidth < 360.dp

            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Surface(
                        shape = RoundedCornerShape(50),
                        color = extras.surfaceLowest.copy(alpha = 0.55f),
                        modifier = Modifier.weight(1f, fill = false)
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(7.dp)
                                    .clip(CircleShape)
                                    .background(extras.onlineGreen)
                            )
                            Spacer(modifier = Modifier.width(6.dp))
                            Text(
                                text = "$availableCount Companions Ready Now",
                                style = MaterialTheme.typography.labelSmall,
                                color = colorScheme.onPrimary,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    }

                    Spacer(modifier = Modifier.width(8.dp))

                    // Stacked Mini Avatars
                    Row(horizontalArrangement = Arrangement.spacedBy((-10).dp)) {
                        listOf(
                            R.drawable.img_avatar_ananya_1797259779196,
                            R.drawable.img_avatar_kabir_1797259777743,
                            R.drawable.img_avatar_meera_1797259779094
                        ).forEach { res ->
                            Image(
                                painter = painterResource(id = res),
                                contentDescription = null,
                                contentScale = ContentScale.Crop,
                                modifier = Modifier
                                    .size(if (narrowHero) 26.dp else 30.dp)
                                    .clip(CircleShape)
                                    .border(1.5.dp, colorScheme.onPrimary.copy(alpha = 0.85f), CircleShape)
                            )
                        }
                    }
                }

                if (narrowHero) {
                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Text(
                            text = "Talk 1-on-1 Instantly",
                            style = MaterialTheme.typography.headlineSmall,
                            color = colorScheme.onPrimary
                        )
                        Text(
                            text = "Private audio calls · No cameras · Verified friends",
                            style = MaterialTheme.typography.bodySmall,
                            color = colorScheme.onPrimary.copy(alpha = 0.88f)
                        )
                        HeroConnectButton(
                            onQuickConnect = onQuickConnect,
                            modifier = Modifier.fillMaxWidth()
                        )
                    }
                } else {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.Bottom
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = "Talk 1-on-1 Instantly",
                                style = MaterialTheme.typography.headlineSmall,
                                color = colorScheme.onPrimary
                            )
                            Spacer(modifier = Modifier.height(3.dp))
                            Text(
                                text = "Private audio calls · No cameras · Verified friends",
                                style = MaterialTheme.typography.bodySmall,
                                color = colorScheme.onPrimary.copy(alpha = 0.88f)
                            )
                        }

                        Spacer(modifier = Modifier.width(12.dp))

                        HeroConnectButton(onQuickConnect = onQuickConnect)
                    }
                }
            }
        }
    }
}

@Composable
private fun HeroConnectButton(
    onQuickConnect: () -> Unit,
    modifier: Modifier = Modifier
) {
    val colorScheme = MaterialTheme.colorScheme
    val extras = LetsConnectThemeExtras.colors
    Surface(
        onClick = onQuickConnect,
        shape = RoundedCornerShape(50),
        color = extras.surfaceLowest,
        border = BorderStroke(1.dp, colorScheme.secondary.copy(alpha = 0.45f)),
        modifier = modifier
            .heightIn(min = 48.dp)
            .testTag("instant_connect_button")
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 16.dp, vertical = 12.dp),
            horizontalArrangement = Arrangement.Center,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Icon(
                imageVector = Icons.Rounded.Bolt,
                contentDescription = null,
                tint = colorScheme.secondary,
                modifier = Modifier.size(18.dp)
            )
            Spacer(modifier = Modifier.width(4.dp))
            Text(
                text = "Connect",
                style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold),
                color = colorScheme.onSurface,
                maxLines = 1,
                softWrap = false,
                overflow = TextOverflow.Ellipsis
            )
        }
    }
}

@Composable
private fun TopicPill(
    emoji: String,
    label: String,
    selected: Boolean,
    testTag: String,
    onClick: () -> Unit
) {
    val colorScheme = MaterialTheme.colorScheme
    val pillColor = if (selected) colorScheme.primary else colorScheme.surfaceVariant

    Surface(
        onClick = onClick,
        shape = RoundedCornerShape(50),
        color = pillColor,
        border = BorderStroke(
            width = 1.dp,
            color = if (selected) colorScheme.primary else colorScheme.outlineVariant
        ),
        modifier = Modifier.testTag(testTag)
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(text = emoji, fontSize = 14.sp)
            Spacer(modifier = Modifier.width(6.dp))
            Text(
                text = label,
                style = MaterialTheme.typography.labelLarge,
                color = if (selected) colorScheme.onPrimary else colorScheme.onSurfaceVariant
            )
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun EditorialCompanionCard(
    companion: ListenerCompanion,
    isPlayingVoice: Boolean,
    onToggleVoiceIntro: () -> Unit,
    onOpenChat: () -> Unit,
    onCallNow: () -> Unit
) {
    val colorScheme = MaterialTheme.colorScheme
    val extras = LetsConnectThemeExtras.colors
    val isAvailable = companion.isOnline && !companion.isOnCall
    val statusColor = when {
        companion.isOnCall -> extras.busyRed
        companion.isOnline -> extras.onlineGreen
        else -> extras.offlineSlate
    }

    val voiceBg by animateColorAsState(
        targetValue = if (isPlayingVoice) colorScheme.secondaryContainer.copy(alpha = 0.65f)
        else colorScheme.surfaceVariant,
        label = "voice_pill_bg"
    )

    val callGradient = if (isAvailable) {
        Brush.horizontalGradient(listOf(colorScheme.primary, colorScheme.primaryContainer, colorScheme.tertiary))
    } else {
        Brush.horizontalGradient(listOf(colorScheme.surfaceVariant, colorScheme.surfaceVariant))
    }

    Surface(
        shape = RoundedCornerShape(24.dp),
        color = colorScheme.surface,
        border = BorderStroke(
            width = 1.dp,
            color = if (isAvailable) colorScheme.outlineVariant else colorScheme.outlineVariant.copy(alpha = 0.65f)
        ),
        shadowElevation = 6.dp,
        modifier = Modifier
            .fillMaxWidth()
            .testTag("companion_card_${companion.id}")
    ) {
        BoxWithConstraints(modifier = Modifier.fillMaxWidth()) {
            val isTightCard = maxWidth < 330.dp
            val avatarSize = if (isTightCard) 64.dp else 72.dp

            Column(modifier = Modifier.padding(if (isTightCard) 14.dp else 16.dp)) {
                Row(verticalAlignment = Alignment.Top) {
                    // Large 3D Portrait with Floating Status Pill
                    Box(
                        modifier = Modifier.width(avatarSize + 4.dp),
                        contentAlignment = Alignment.TopCenter
                    ) {
                        Image(
                            painter = painterResource(id = companion.avatarRes),
                            contentDescription = "${companion.nickname} avatar",
                            contentScale = ContentScale.Crop,
                            modifier = Modifier
                                .size(avatarSize)
                                .clip(CircleShape)
                                .border(
                                    width = 2.5.dp,
                                    brush = Brush.linearGradient(
                                        listOf(colorScheme.primary, colorScheme.tertiary, colorScheme.secondary)
                                    ),
                                    shape = CircleShape
                                )
                        )
                        Surface(
                            shape = RoundedCornerShape(50),
                            color = statusColor,
                            border = BorderStroke(2.dp, colorScheme.surface),
                            modifier = Modifier
                                .align(Alignment.BottomCenter)
                                .padding(top = avatarSize - 14.dp)
                        ) {
                            Text(
                                text = when {
                                    companion.isOnCall -> "ON CALL"
                                    companion.isOnline -> "ONLINE"
                                    else -> "OFFLINE"
                                },
                                style = MaterialTheme.typography.labelSmall.copy(
                                    fontSize = 9.sp,
                                    fontWeight = FontWeight.Bold
                                ),
                                color = colorScheme.onPrimary,
                                modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp)
                            )
                        }
                    }

                    Spacer(modifier = Modifier.width(12.dp))

                    Column(modifier = Modifier.weight(1f)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier.weight(1f)
                            ) {
                                Text(
                                    text = companion.nickname,
                                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                                    color = colorScheme.onSurface,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                    modifier = Modifier.weight(1f, fill = false)
                                )
                                Spacer(modifier = Modifier.width(4.dp))
                                Icon(
                                    imageVector = Icons.Rounded.Verified,
                                    contentDescription = "Verified companion",
                                    tint = colorScheme.secondary,
                                    modifier = Modifier.size(16.dp)
                                )
                            }

                            Spacer(modifier = Modifier.width(6.dp))

                            // Rating Pill
                            Surface(
                                shape = RoundedCornerShape(50),
                                color = extras.coinGoldContainer
                            ) {
                                Row(
                                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Icon(
                                        imageVector = Icons.Rounded.Star,
                                        contentDescription = "Rating",
                                        tint = extras.coinGold,
                                        modifier = Modifier.size(13.dp)
                                    )
                                    Spacer(modifier = Modifier.width(3.dp))
                                    Text(
                                        text = "${companion.ratingAvg}",
                                        style = MaterialTheme.typography.labelSmall.copy(
                                            fontFamily = MonoFontFamily,
                                            fontWeight = FontWeight.Bold
                                        ),
                                        color = extras.onCoinGoldContainer
                                    )
                                }
                            }
                        }

                        Spacer(modifier = Modifier.height(6.dp))

                        // Mini Language Chips (FlowRow prevents overflow on small screens/large text)
                        FlowRow(
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                            verticalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            companion.languages.take(3).forEach { lang ->
                                Surface(
                                    shape = RoundedCornerShape(50),
                                    color = colorScheme.secondaryContainer.copy(alpha = 0.75f)
                                ) {
                                    Text(
                                        text = lang,
                                        style = MaterialTheme.typography.labelSmall,
                                        color = colorScheme.onSecondaryContainer,
                                        modifier = Modifier.padding(horizontal = 9.dp, vertical = 3.dp)
                                    )
                                }
                            }
                        }

                        Spacer(modifier = Modifier.height(8.dp))

                        Text(
                            text = companion.bio,
                            style = MaterialTheme.typography.bodyMedium,
                            color = colorScheme.onSurfaceVariant,
                            maxLines = 2,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                }

                Spacer(modifier = Modifier.height(14.dp))

                // Animated Waveform Voice Intro Preview
                Surface(
                    shape = RoundedCornerShape(16.dp),
                    color = voiceBg,
                    border = BorderStroke(
                        1.dp,
                        if (isPlayingVoice) colorScheme.secondary else colorScheme.outlineVariant
                    ),
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable(onClick = onToggleVoiceIntro)
                        .testTag("voice_intro_${companion.id}")
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 12.dp, vertical = 10.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Box(
                            modifier = Modifier
                                .size(34.dp)
                                .clip(CircleShape)
                                .background(if (isPlayingVoice) colorScheme.secondary else colorScheme.surface),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(
                                imageVector = if (isPlayingVoice) Icons.Rounded.Stop else Icons.Rounded.PlayArrow,
                                contentDescription = if (isPlayingVoice) "Stop voice intro" else "Play voice intro",
                                tint = if (isPlayingVoice) colorScheme.onSecondary else colorScheme.secondary,
                                modifier = Modifier.size(18.dp)
                            )
                        }
                        Spacer(modifier = Modifier.width(10.dp))
                        AnimatedVoiceWaveform(
                            isPlaying = isPlayingVoice,
                            modifier = Modifier
                                .weight(1f)
                                .height(22.dp)
                        )
                        Spacer(modifier = Modifier.width(10.dp))
                        Text(
                            text = if (isPlayingVoice) "Playing" else "0:0${companion.voiceIntroDurationSec}",
                            style = MaterialTheme.typography.labelSmall.copy(fontFamily = MonoFontFamily),
                            color = if (isPlayingVoice) colorScheme.secondary else colorScheme.onSurfaceVariant
                        )
                    }
                }

                Spacer(modifier = Modifier.height(14.dp))

                // Footer: Clean two-tier layout so Rate, Chat, and Call Now are 100% visible on every mobile width
                Column(
                    modifier = Modifier.fillMaxWidth(),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.weight(1f)
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.MonetizationOn,
                                contentDescription = null,
                                tint = extras.coinGold,
                                modifier = Modifier.size(17.dp)
                            )
                            Spacer(modifier = Modifier.width(4.dp))
                            Text(
                                text = "${companion.pricePerMinuteCoins} coins/min",
                                style = MaterialTheme.typography.titleSmall.copy(
                                    fontFamily = MonoFontFamily,
                                    fontWeight = FontWeight.Bold
                                ),
                                color = colorScheme.onSurface,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = "${companion.totalCallsCompleted}+ calls",
                            style = MaterialTheme.typography.labelSmall,
                            color = colorScheme.onSurfaceVariant,
                            maxLines = 1,
                            softWrap = false
                        )
                    }

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Surface(
                            onClick = onOpenChat,
                            shape = RoundedCornerShape(50),
                            color = colorScheme.surfaceVariant,
                            border = BorderStroke(1.dp, colorScheme.outlineVariant),
                            modifier = Modifier
                                .weight(0.42f)
                                .heightIn(min = 48.dp)
                                .testTag("chat_button_${companion.id}")
                        ) {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(horizontal = 10.dp, vertical = 12.dp),
                                horizontalArrangement = Arrangement.Center,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Icon(
                                    imageVector = Icons.Outlined.ChatBubbleOutline,
                                    contentDescription = "Chat",
                                    tint = colorScheme.secondary,
                                    modifier = Modifier.size(16.dp)
                                )
                                Spacer(modifier = Modifier.width(6.dp))
                                Text(
                                    text = "Chat",
                                    style = MaterialTheme.typography.labelLarge,
                                    color = colorScheme.onSurface,
                                    maxLines = 1,
                                    softWrap = false,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                        }

                        Surface(
                            onClick = onCallNow,
                            enabled = isAvailable,
                            shape = RoundedCornerShape(50),
                            color = Color.Transparent,
                            modifier = Modifier
                                .weight(0.58f)
                                .heightIn(min = 48.dp)
                                .testTag("call_button_${companion.id}")
                        ) {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .heightIn(min = 48.dp)
                                    .background(callGradient, RoundedCornerShape(50))
                                    .padding(horizontal = 12.dp, vertical = 12.dp),
                                horizontalArrangement = Arrangement.Center,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Icon(
                                    imageVector = Icons.Rounded.Call,
                                    contentDescription = null,
                                    tint = if (isAvailable) colorScheme.onPrimary else colorScheme.onSurfaceVariant,
                                    modifier = Modifier.size(16.dp)
                                )
                                Spacer(modifier = Modifier.width(6.dp))
                                Text(
                                    text = if (isAvailable) "Call Now" else "Busy",
                                    style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold),
                                    color = if (isAvailable) colorScheme.onPrimary else colorScheme.onSurfaceVariant,
                                    maxLines = 1,
                                    softWrap = false,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun AnimatedVoiceWaveform(
    isPlaying: Boolean,
    modifier: Modifier = Modifier
) {
    val colorScheme = MaterialTheme.colorScheme
    val baseHeights = remember {
        listOf(0.35f, 0.7f, 0.5f, 0.9f, 0.6f, 0.4f, 0.85f, 1.0f, 0.55f, 0.75f, 0.45f, 0.8f, 0.65f, 0.9f, 0.5f, 0.35f, 0.6f, 0.4f)
    }

    val phase = if (isPlaying) {
        val transition = rememberInfiniteTransition(label = "wave_anim")
        transition.animateFloat(
            initialValue = 0f,
            targetValue = 6.283f,
            animationSpec = infiniteRepeatable(
                animation = tween(900, easing = LinearEasing),
                repeatMode = RepeatMode.Restart
            ),
            label = "wave_phase"
        ).value
    } else {
        0f
    }

    Row(
        modifier = modifier,
        horizontalArrangement = Arrangement.spacedBy(3.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        baseHeights.forEachIndexed { idx, base ->
            val animatedFraction = if (isPlaying) {
                (0.28f + 0.72f * abs(sin(phase + idx * 0.55f))).coerceIn(0.25f, 1f)
            } else {
                base
            }
            Box(
                modifier = Modifier
                    .weight(1f)
                    .height((20.dp * animatedFraction).coerceAtLeast(4.dp))
                    .clip(RoundedCornerShape(50))
                    .background(
                        if (isPlaying) colorScheme.secondary
                        else colorScheme.onSurfaceVariant.copy(alpha = 0.42f)
                    )
            )
        }
    }
}
