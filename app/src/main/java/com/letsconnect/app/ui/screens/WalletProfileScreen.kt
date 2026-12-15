package com.letsconnect.app.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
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
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Logout
import androidx.compose.material.icons.rounded.AccountBalanceWallet
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.HealthAndSafety
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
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
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.letsconnect.app.R
import com.letsconnect.app.data.model.HostApplicationStatus
import com.letsconnect.app.data.model.WalletTransaction
import com.letsconnect.app.data.model.UserSession
import com.letsconnect.app.ui.theme.LetsConnectThemeExtras
import com.letsconnect.app.ui.theme.MonoFontFamily
import com.letsconnect.app.ui.theme.adaptiveMetrics
import com.letsconnect.app.ui.viewmodel.LetsConnectUiState

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun WalletProfileScreen(
    uiState: LetsConnectUiState,
    onOpenRecharge: () -> Unit,
    onOpenHostPortal: () -> Unit,
    onRequestPayout: (String) -> Unit,
    onSignOut: () -> Unit,
    modifier: Modifier = Modifier
) {
    val colorScheme = MaterialTheme.colorScheme
    val extras = LetsConnectThemeExtras.colors
    val session = uiState.session
    var showHelplinesDialog by remember { mutableStateOf(false) }
    var showPayoutDialog by remember { mutableStateOf(false) }

    BoxWithConstraints(
        modifier = modifier
            .fillMaxSize()
            .background(colorScheme.background)
            .drawBehind {
                val baseRadius = size.minDimension
                drawCircle(
                    brush = Brush.radialGradient(
                        colors = listOf(
                            colorScheme.tertiary.copy(alpha = 0.2f),
                            Color.Transparent
                        ),
                        center = Offset(size.width * 0.85f, 0f),
                        radius = baseRadius * 0.7f
                    ),
                    radius = baseRadius * 0.7f,
                    center = Offset(size.width * 0.85f, 0f)
                )
            },
        contentAlignment = Alignment.TopCenter
    ) {
        val metrics = adaptiveMetrics()

        if (metrics.useTwoPane) {
            // Optimized Two-Column Tablet Dashboard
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
                item {
                    Text(
                        text = "My Profile & Wallet",
                        style = MaterialTheme.typography.headlineMedium,
                        color = colorScheme.onBackground
                    )
                }

                item {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(20.dp),
                        verticalAlignment = Alignment.Top
                    ) {
                        // Left Column: Identity + Wallet + Host Portal
                        Column(
                            modifier = Modifier.weight(1.05f),
                            verticalArrangement = Arrangement.spacedBy(16.dp)
                        ) {
                            if (session != null) {
                                IdentityCard(session = session)
                            }
                            WalletSummaryCard(
                                uiState = uiState,
                                onOpenRecharge = onOpenRecharge,
                                onOpenPayout = { showPayoutDialog = true }
                            )
                            if (session != null) {
                                HostPortalEntryCard(
                                    session = session,
                                    onOpenHostPortal = onOpenHostPortal
                                )
                            }
                        }

                        // Right Column: Coin Ledger + Safety & Sign Out
                        Column(
                            modifier = Modifier.weight(0.95f),
                            verticalArrangement = Arrangement.spacedBy(12.dp)
                        ) {
                            Text(
                                text = "Coin Ledger",
                                style = MaterialTheme.typography.titleLarge,
                                color = colorScheme.onBackground
                            )
                            uiState.transactions.forEach { tx ->
                                LedgerTransactionRow(tx = tx)
                            }
                            Spacer(modifier = Modifier.height(6.dp))
                            AccountActionButtons(
                                onShowHelplines = { showHelplinesDialog = true },
                                onSignOut = onSignOut
                            )
                        }
                    }
                }

                item { Spacer(modifier = Modifier.height(16.dp)) }
            }
        } else {
            // Adaptive Phone & Narrow Screen Layout
            LazyColumn(
                modifier = Modifier
                    .fillMaxSize()
                    .widthIn(max = 720.dp),
                contentPadding = PaddingValues(
                    horizontal = metrics.horizontalPadding,
                    vertical = metrics.verticalPadding
                ),
                verticalArrangement = Arrangement.spacedBy(metrics.sectionSpacing)
            ) {
                item {
                    Text(
                        text = "My Profile & Wallet",
                        style = MaterialTheme.typography.headlineMedium,
                        color = colorScheme.onBackground
                    )
                }

                if (session != null) {
                    item { IdentityCard(session = session) }
                }

                item {
                    WalletSummaryCard(
                        uiState = uiState,
                        onOpenRecharge = onOpenRecharge,
                        onOpenPayout = { showPayoutDialog = true }
                    )
                }

                if (session != null) {
                    item {
                        HostPortalEntryCard(
                            session = session,
                            onOpenHostPortal = onOpenHostPortal
                        )
                    }
                }

                item {
                    Text(
                        text = "Coin Ledger",
                        style = MaterialTheme.typography.titleLarge,
                        color = colorScheme.onBackground
                    )
                }

                items(uiState.transactions, key = { it.id }) { tx ->
                    LedgerTransactionRow(tx = tx)
                }

                item {
                    AccountActionButtons(
                        onShowHelplines = { showHelplinesDialog = true },
                        onSignOut = onSignOut
                    )
                }

                item { Spacer(modifier = Modifier.height(16.dp)) }
            }
        }
    }

    if (showPayoutDialog) {
        var upiId by remember { mutableStateOf("") }
        AlertDialog(
            onDismissRequest = { showPayoutDialog = false },
            containerColor = colorScheme.surface,
            title = { Text("Request UPI Payout") },
            text = {
                Column(
                    modifier = Modifier.verticalScroll(rememberScrollState()),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Text(
                        text = "Available to withdraw: ${uiState.earnedCoins} Coins (1% TDS with verified PAN, processed in 3-5 days).",
                        style = MaterialTheme.typography.bodySmall,
                        color = colorScheme.onSurfaceVariant
                    )
                    OutlinedTextField(
                        value = upiId,
                        onValueChange = { upiId = it },
                        label = { Text("UPI ID") },
                        placeholder = { Text("yourname@okaxis") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        onRequestPayout(upiId.trim())
                        showPayoutDialog = false
                    },
                    shape = RoundedCornerShape(50)
                ) {
                    Text("Submit Request")
                }
            },
            dismissButton = {
                TextButton(onClick = { showPayoutDialog = false }) {
                    Text("Cancel", color = colorScheme.secondary)
                }
            }
        )
    }

    if (showHelplinesDialog) {
        AlertDialog(
            onDismissRequest = { showHelplinesDialog = false },
            containerColor = colorScheme.surface,
            title = { Text("24/7 Support Helplines") },
            text = {
                Column(
                    modifier = Modifier.verticalScroll(rememberScrollState()),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Text(
                        text = "LetsConnect is for social friendship only. If you or someone you know needs professional crisis care, please reach out:",
                        style = MaterialTheme.typography.bodySmall,
                        color = colorScheme.onSurfaceVariant
                    )
                    uiState.helplines.forEach { line ->
                        Surface(
                            shape = RoundedCornerShape(14.dp),
                            color = colorScheme.surfaceVariant,
                            border = BorderStroke(1.dp, colorScheme.outlineVariant)
                        ) {
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(12.dp)
                            ) {
                                Text(
                                    text = "${line.name} · ${line.hours}",
                                    style = MaterialTheme.typography.titleSmall,
                                    color = colorScheme.onSurface
                                )
                                Text(
                                    text = line.phoneNumber,
                                    style = MaterialTheme.typography.labelLarge.copy(fontFamily = MonoFontFamily),
                                    color = extras.onlineGreen
                                )
                                Text(
                                    text = line.description,
                                    style = MaterialTheme.typography.bodySmall,
                                    color = colorScheme.onSurfaceVariant
                                )
                            }
                        }
                    }
                }
            },
            confirmButton = {
                TextButton(onClick = { showHelplinesDialog = false }) {
                    Text("Close", color = colorScheme.secondary)
                }
            }
        )
    }
}

@Composable
private fun IdentityCard(session: UserSession) {
    val colorScheme = MaterialTheme.colorScheme
    val extras = LetsConnectThemeExtras.colors
    Surface(
        shape = RoundedCornerShape(24.dp),
        color = colorScheme.surface,
        border = BorderStroke(1.dp, colorScheme.outlineVariant)
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(16.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Box(modifier = Modifier.size(60.dp)) {
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .clip(CircleShape)
                        .background(
                            Brush.linearGradient(
                                listOf(
                                    colorScheme.primary,
                                    colorScheme.tertiary,
                                    colorScheme.secondary
                                )
                            )
                        )
                        .padding(3.dp)
                ) {
                    Image(
                        painter = painterResource(id = R.drawable.img_avatar_ananya_1797259779196),
                        contentDescription = session.nickname,
                        contentScale = ContentScale.Crop,
                        modifier = Modifier
                            .fillMaxSize()
                            .clip(CircleShape)
                            .border(2.dp, colorScheme.background, CircleShape)
                    )
                }
                Box(
                    modifier = Modifier
                        .size(14.dp)
                        .align(Alignment.BottomEnd)
                        .clip(CircleShape)
                        .background(extras.onlineGreen)
                        .border(2.dp, colorScheme.surface, CircleShape)
                )
            }
            Spacer(modifier = Modifier.width(14.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = session.nickname,
                    style = MaterialTheme.typography.titleMedium,
                    color = colorScheme.onSurface,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Text(
                    text = "${session.phoneNumber} · ${
                        when (session.hostStatus) {
                            HostApplicationStatus.APPROVED -> "Approved Host"
                            HostApplicationStatus.PENDING_REVIEW -> "Host Review Pending"
                            HostApplicationStatus.NOT_APPLIED -> "Caller"
                        }
                    }",
                    style = MaterialTheme.typography.bodySmall,
                    color = colorScheme.onSurfaceVariant,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis
                )
                Spacer(modifier = Modifier.height(2.dp))
                Text(
                    text = "Verified Member",
                    style = MaterialTheme.typography.labelSmall,
                    color = colorScheme.secondary
                )
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun WalletSummaryCard(
    uiState: LetsConnectUiState,
    onOpenRecharge: () -> Unit,
    onOpenPayout: () -> Unit
) {
    val colorScheme = MaterialTheme.colorScheme
    val extras = LetsConnectThemeExtras.colors
    Card(
        shape = RoundedCornerShape(24.dp),
        colors = CardDefaults.cardColors(containerColor = colorScheme.surface),
        border = BorderStroke(1.dp, colorScheme.outlineVariant)
    ) {
        Column(modifier = Modifier.padding(18.dp)) {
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
                        imageVector = Icons.Rounded.AccountBalanceWallet,
                        contentDescription = null,
                        tint = extras.coinGold,
                        modifier = Modifier.size(20.dp)
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        text = "My Wallet",
                        style = MaterialTheme.typography.titleSmall,
                        color = colorScheme.onSurface
                    )
                }
                Text(
                    text = "Instant Top-up",
                    style = MaterialTheme.typography.labelMedium,
                    color = colorScheme.secondary
                )
            }

            Spacer(modifier = Modifier.height(14.dp))

            BoxWithConstraints(modifier = Modifier.fillMaxWidth()) {
                val stackBalanceRow = maxWidth < 300.dp
                if (stackBalanceRow) {
                    Column(
                        modifier = Modifier.fillMaxWidth(),
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Column {
                            Text(
                                text = "${uiState.coinBalance} Coins",
                                style = MaterialTheme.typography.headlineMedium.copy(
                                    fontFamily = MonoFontFamily,
                                    fontWeight = FontWeight.Bold
                                ),
                                color = colorScheme.onSurface,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Text(
                                text = "Available for 1-on-1 voice calls",
                                style = MaterialTheme.typography.bodySmall,
                                color = colorScheme.onSurfaceVariant
                            )
                        }
                        Button(
                            onClick = onOpenRecharge,
                            shape = RoundedCornerShape(50),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = extras.coinGold,
                                contentColor = extras.onCoinGold
                            ),
                            contentPadding = PaddingValues(horizontal = 16.dp, vertical = 12.dp),
                            modifier = Modifier
                                .fillMaxWidth()
                                .heightIn(min = 48.dp)
                                .testTag("wallet_add_coins_button")
                        ) {
                            Icon(Icons.Rounded.Add, contentDescription = null, modifier = Modifier.size(17.dp))
                            Spacer(modifier = Modifier.width(4.dp))
                            Text(
                                text = "Recharge",
                                style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold),
                                maxLines = 1,
                                softWrap = false
                            )
                        }
                    }
                } else {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = "${uiState.coinBalance} Coins",
                                style = MaterialTheme.typography.headlineMedium.copy(
                                    fontFamily = MonoFontFamily,
                                    fontWeight = FontWeight.Bold
                                ),
                                color = colorScheme.onSurface,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Text(
                                text = "Available for 1-on-1 voice calls",
                                style = MaterialTheme.typography.bodySmall,
                                color = colorScheme.onSurfaceVariant
                            )
                        }
                        Spacer(modifier = Modifier.width(10.dp))
                        Button(
                            onClick = onOpenRecharge,
                            shape = RoundedCornerShape(50),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = extras.coinGold,
                                contentColor = extras.onCoinGold
                            ),
                            contentPadding = PaddingValues(horizontal = 16.dp, vertical = 12.dp),
                            modifier = Modifier
                                .heightIn(min = 48.dp)
                                .testTag("wallet_add_coins_button")
                        ) {
                            Icon(Icons.Rounded.Add, contentDescription = null, modifier = Modifier.size(17.dp))
                            Spacer(modifier = Modifier.width(4.dp))
                            Text(
                                text = "Recharge",
                                style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold),
                                maxLines = 1,
                                softWrap = false
                            )
                        }
                    }
                }
            }

            Spacer(modifier = Modifier.height(16.dp))

            Surface(
                shape = RoundedCornerShape(16.dp),
                color = colorScheme.surfaceVariant,
                border = BorderStroke(1.dp, colorScheme.outlineVariant)
            ) {
                BoxWithConstraints(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(14.dp)
                ) {
                    val stackPayoutRow = maxWidth < 290.dp
                    if (stackPayoutRow) {
                        Column(
                            modifier = Modifier.fillMaxWidth(),
                            verticalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Column {
                                Text(
                                    text = "Host Earned Coins (60% Share)",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = colorScheme.onSurfaceVariant
                                )
                                Text(
                                    text = "${uiState.earnedCoins} Coins (≈ ₹${uiState.earnedCoins})",
                                    style = MaterialTheme.typography.titleMedium.copy(
                                        fontFamily = MonoFontFamily
                                    ),
                                    color = extras.onlineGreen,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                            OutlinedButton(
                                onClick = onOpenPayout,
                                shape = RoundedCornerShape(50),
                                border = BorderStroke(1.dp, colorScheme.secondary.copy(alpha = 0.7f)),
                                colors = ButtonDefaults.outlinedButtonColors(contentColor = colorScheme.secondary),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .heightIn(min = 46.dp)
                                    .testTag("wallet_withdraw_upi_button")
                            ) {
                                Text("UPI Payout", maxLines = 1, softWrap = false)
                            }
                        }
                    } else {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = "Host Earned Coins (60% Share)",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = colorScheme.onSurfaceVariant
                                )
                                Text(
                                    text = "${uiState.earnedCoins} Coins (≈ ₹${uiState.earnedCoins})",
                                    style = MaterialTheme.typography.titleMedium.copy(
                                        fontFamily = MonoFontFamily
                                    ),
                                    color = extras.onlineGreen,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                            Spacer(modifier = Modifier.width(10.dp))
                            OutlinedButton(
                                onClick = onOpenPayout,
                                shape = RoundedCornerShape(50),
                                border = BorderStroke(1.dp, colorScheme.secondary.copy(alpha = 0.7f)),
                                colors = ButtonDefaults.outlinedButtonColors(contentColor = colorScheme.secondary),
                                modifier = Modifier
                                    .heightIn(min = 46.dp)
                                    .testTag("wallet_withdraw_upi_button")
                            ) {
                                Text("UPI Payout", maxLines = 1, softWrap = false)
                            }
                        }
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun HostPortalEntryCard(
    session: UserSession,
    onOpenHostPortal: () -> Unit
) {
    val colorScheme = MaterialTheme.colorScheme
    val extras = LetsConnectThemeExtras.colors
    val hostBannerBrush = Brush.horizontalGradient(
        colors = listOf(
            colorScheme.primary,
            colorScheme.tertiary,
            colorScheme.secondaryContainer
        )
    )
    Surface(
        onClick = onOpenHostPortal,
        shape = RoundedCornerShape(24.dp),
        color = colorScheme.surface,
        border = BorderStroke(1.dp, colorScheme.outlineVariant),
        modifier = Modifier.testTag("host_mode_switch")
    ) {
        BoxWithConstraints(
            modifier = Modifier
                .fillMaxWidth()
                .background(hostBannerBrush)
                .padding(18.dp)
        ) {
            val stackBanner = maxWidth < 310.dp
            val bannerCopy: @Composable (Modifier) -> Unit = { copyModifier ->
                Column(modifier = copyModifier) {
                    Text(
                        text = when (session.hostStatus) {
                            HostApplicationStatus.APPROVED -> if (session.isHostOnline) "● ONLINE HOST" else "✓ APPROVED HOST"
                            HostApplicationStatus.PENDING_REVIEW -> "⏳ APPLICATION UNDER REVIEW"
                            HostApplicationStatus.NOT_APPLIED -> "EARN FROM HOME"
                        },
                        style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
                        color = colorScheme.onPrimary.copy(alpha = 0.92f)
                    )
                    Spacer(modifier = Modifier.height(2.dp))
                    Text(
                        text = when (session.hostStatus) {
                            HostApplicationStatus.APPROVED -> "Open Host Portal"
                            HostApplicationStatus.PENDING_REVIEW -> "Host Application Pending"
                            HostApplicationStatus.NOT_APPLIED -> "Become a LetsConnect Host"
                        },
                        style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                        color = colorScheme.onPrimary
                    )
                    Spacer(modifier = Modifier.height(3.dp))
                    Text(
                        text = when (session.hostStatus) {
                            HostApplicationStatus.APPROVED -> "Manage availability & view your Admin-assigned rate."
                            HostApplicationStatus.PENDING_REVIEW -> "We'll get back to you once Admin approves your profile."
                            HostApplicationStatus.NOT_APPLIED -> "Simple 4-step registration · Admin sets your call rate."
                        },
                        style = MaterialTheme.typography.bodySmall,
                        color = colorScheme.onPrimary.copy(alpha = 0.88f)
                    )
                }
            }

            val actionPill: @Composable (Modifier) -> Unit = { pillModifier ->
                Surface(
                    shape = RoundedCornerShape(50),
                    color = extras.surfaceLowest,
                    modifier = pillModifier
                ) {
                    Box(
                        contentAlignment = Alignment.Center,
                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp)
                    ) {
                        Text(
                            text = when (session.hostStatus) {
                                HostApplicationStatus.APPROVED -> "Open →"
                                HostApplicationStatus.PENDING_REVIEW -> "View →"
                                HostApplicationStatus.NOT_APPLIED -> "Register →"
                            },
                            style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold),
                            color = colorScheme.onSurface,
                            maxLines = 1,
                            softWrap = false
                        )
                    }
                }
            }

            if (stackBanner) {
                Column(
                    modifier = Modifier.fillMaxWidth(),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    bannerCopy(Modifier.fillMaxWidth())
                    actionPill(Modifier.fillMaxWidth())
                }
            } else {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    bannerCopy(Modifier.weight(1f))
                    actionPill(Modifier)
                }
            }
        }
    }
}

@Composable
private fun LedgerTransactionRow(tx: WalletTransaction) {
    val colorScheme = MaterialTheme.colorScheme
    val extras = LetsConnectThemeExtras.colors
    Surface(
        shape = RoundedCornerShape(18.dp),
        color = colorScheme.surface,
        border = BorderStroke(1.dp, colorScheme.outlineVariant)
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 14.dp, vertical = 12.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.weight(1f)
            ) {
                Icon(
                    imageVector = Icons.Rounded.AccountBalanceWallet,
                    contentDescription = null,
                    tint = if (tx.coinDelta >= 0) extras.onlineGreen else colorScheme.secondary,
                    modifier = Modifier.size(20.dp)
                )
                Spacer(modifier = Modifier.width(12.dp))
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = tx.title,
                        style = MaterialTheme.typography.titleSmall,
                        color = colorScheme.onSurface,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    Text(
                        text = "${tx.subtitle} · ${tx.timestampLabel}",
                        style = MaterialTheme.typography.bodySmall,
                        color = colorScheme.onSurfaceVariant,
                        maxLines = 2,
                        overflow = TextOverflow.Ellipsis
                    )
                }
            }
            Spacer(modifier = Modifier.width(8.dp))
            Text(
                text = if (tx.coinDelta >= 0) "+${tx.coinDelta}" else "${tx.coinDelta}",
                style = MaterialTheme.typography.titleSmall.copy(
                    fontFamily = MonoFontFamily,
                    fontWeight = FontWeight.Bold
                ),
                color = if (tx.coinDelta >= 0) extras.onlineGreen else extras.busyRed
            )
        }
    }
}

@Composable
private fun AccountActionButtons(
    onShowHelplines: () -> Unit,
    onSignOut: () -> Unit
) {
    val extras = LetsConnectThemeExtras.colors
    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        OutlinedButton(
            onClick = onShowHelplines,
            shape = RoundedCornerShape(50),
            border = BorderStroke(1.dp, extras.onlineGreen.copy(alpha = 0.5f)),
            colors = ButtonDefaults.outlinedButtonColors(contentColor = extras.onOnlineGreenContainer),
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(min = 50.dp)
                .testTag("crisis_helplines_button")
        ) {
            Icon(
                Icons.Rounded.HealthAndSafety,
                contentDescription = null,
                tint = extras.onlineGreen,
                modifier = Modifier.size(18.dp)
            )
            Spacer(modifier = Modifier.width(8.dp))
            Text(
                text = "24/7 National Support Helplines (India)",
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
        }

        OutlinedButton(
            onClick = onSignOut,
            shape = RoundedCornerShape(50),
            colors = ButtonDefaults.outlinedButtonColors(contentColor = extras.busyRed),
            border = BorderStroke(1.dp, extras.busyRed.copy(alpha = 0.5f)),
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(min = 50.dp)
                .testTag("sign_out_button")
        ) {
            Icon(Icons.AutoMirrored.Rounded.Logout, contentDescription = null, modifier = Modifier.size(18.dp))
            Spacer(modifier = Modifier.width(8.dp))
            Text("Sign Out", maxLines = 1, softWrap = false)
        }
    }
}
