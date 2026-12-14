package com.letsconnect.app.ui.screens

import androidx.annotation.DrawableRes
import androidx.compose.animation.AnimatedContent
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
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowForward
import androidx.compose.material.icons.rounded.FaceRetouchingNatural
import androidx.compose.material.icons.rounded.Headphones
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.VerifiedUser
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.scale
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.letsconnect.app.R
import com.letsconnect.app.ui.theme.AdaptiveMetrics
import com.letsconnect.app.ui.theme.LetsConnectThemeExtras
import com.letsconnect.app.ui.theme.adaptiveMetrics
import com.letsconnect.app.ui.viewmodel.LetsConnectUiState

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun LoginScreen(
    uiState: LetsConnectUiState,
    onSendOtp: (String) -> Unit,
    onVerifyOtp: (String, String) -> Unit,
    onEditPhone: () -> Unit
) {
    var phoneInput by rememberSaveable { mutableStateOf("") }
    var otpInput by rememberSaveable { mutableStateOf("") }

    val colorScheme = MaterialTheme.colorScheme
    val extras = LetsConnectThemeExtras.colors

    val ctaGradient = Brush.horizontalGradient(
        colors = listOf(colorScheme.primary, colorScheme.primaryContainer, colorScheme.tertiary)
    )
    val cardBorderBrush = Brush.linearGradient(
        colors = listOf(
            colorScheme.primary.copy(alpha = 0.55f),
            colorScheme.tertiary.copy(alpha = 0.45f),
            colorScheme.secondary.copy(alpha = 0.45f)
        )
    )

    BoxWithConstraints(
        modifier = Modifier
            .fillMaxSize()
            .background(
                Brush.verticalGradient(
                    colors = listOf(
                        colorScheme.background,
                        extras.surfaceLowest,
                        colorScheme.background
                    )
                )
            )
            .drawBehind {
                val baseRadius = size.minDimension
                drawCircle(
                    brush = Brush.radialGradient(
                        colors = listOf(
                            colorScheme.primary.copy(alpha = 0.30f),
                            colorScheme.tertiary.copy(alpha = 0.14f),
                            Color.Transparent
                        ),
                        center = Offset(size.width * 0.5f, size.height * 0.17f),
                        radius = baseRadius * 0.85f
                    ),
                    radius = baseRadius * 0.85f,
                    center = Offset(size.width * 0.5f, size.height * 0.17f)
                )
                drawCircle(
                    brush = Brush.radialGradient(
                        colors = listOf(
                            colorScheme.secondary.copy(alpha = 0.18f),
                            Color.Transparent
                        ),
                        center = Offset(size.width * 0.90f, size.height * 0.38f),
                        radius = baseRadius * 0.58f
                    ),
                    radius = baseRadius * 0.58f,
                    center = Offset(size.width * 0.90f, size.height * 0.38f)
                )
                drawCircle(
                    brush = Brush.radialGradient(
                        colors = listOf(
                            colorScheme.tertiary.copy(alpha = 0.22f),
                            Color.Transparent
                        ),
                        center = Offset(size.width * 0.12f, size.height * 0.72f),
                        radius = baseRadius * 0.65f
                    ),
                    radius = baseRadius * 0.65f,
                    center = Offset(size.width * 0.12f, size.height * 0.72f)
                )
            }
            .windowInsetsPadding(WindowInsets.safeDrawing)
            .imePadding(),
        contentAlignment = Alignment.Center
    ) {
        val metrics = adaptiveMetrics()
        val scrollState = rememberScrollState()

        if (metrics.useTwoPane) {
            // Balanced Two-Pane Tablet & Landscape Layout
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .verticalScroll(scrollState)
                    .padding(
                        horizontal = metrics.horizontalPadding,
                        vertical = if (metrics.isShortHeight) 14.dp else 28.dp
                    ),
                contentAlignment = Alignment.Center
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .widthIn(max = 1040.dp),
                    horizontalArrangement = Arrangement.spacedBy(if (metrics.isExpanded) 44.dp else 24.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    // Left Pane: Brand Pill + Constellation + Editorial Headline + Trust Pills
                    Column(
                        modifier = Modifier.weight(1f),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        BrandPill()
                        Spacer(modifier = Modifier.height(if (metrics.isShortHeight) 10.dp else 18.dp))
                        CompanionHeroConstellation(
                            compact = metrics.isShortHeight,
                            availableWidth = (metrics.maxWidth * 0.44f).coerceAtMost(360.dp)
                        )
                        Spacer(modifier = Modifier.height(if (metrics.isShortHeight) 8.dp else 16.dp))
                        LoginHeadlineBlock(metrics = metrics)
                        Spacer(modifier = Modifier.height(14.dp))
                        TrustBadgesSection(useFlow = false)
                    }

                    // Right Pane: Frosted Glass Auth Card + Encryption Terms
                    Column(
                        modifier = Modifier
                            .weight(1f)
                            .widthIn(max = 460.dp),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        AuthCard(
                            uiState = uiState,
                            metrics = metrics,
                            phoneInput = phoneInput,
                            otpInput = otpInput,
                            onPhoneChange = { phoneInput = it },
                            onOtpChange = { otpInput = it },
                            onSendOtp = onSendOtp,
                            onVerifyOtp = onVerifyOtp,
                            onEditPhone = {
                                otpInput = ""
                                onEditPhone()
                            },
                            ctaGradient = ctaGradient,
                            cardBorderBrush = cardBorderBrush
                        )
                        Spacer(modifier = Modifier.height(14.dp))
                        TermsFooter()
                    }
                }
            }
        } else {
            // Adaptive Portrait Phone & Small Foldable Layout
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .widthIn(max = 500.dp)
                    .verticalScroll(scrollState)
                    .padding(
                        horizontal = if (metrics.isSmallPhone) 14.dp else 22.dp,
                        vertical = if (metrics.isSmallPhone) 14.dp else 18.dp
                    ),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                BrandPill()

                Spacer(modifier = Modifier.height(if (metrics.isSmallPhone) 12.dp else 16.dp))

                CompanionHeroConstellation(
                    compact = metrics.isSmallPhone,
                    availableWidth = metrics.maxWidth - (if (metrics.isSmallPhone) 28.dp else 44.dp)
                )

                Spacer(modifier = Modifier.height(if (metrics.isSmallPhone) 10.dp else 14.dp))

                LoginHeadlineBlock(metrics = metrics)

                Spacer(modifier = Modifier.height(if (metrics.isSmallPhone) 16.dp else 22.dp))

                AuthCard(
                    uiState = uiState,
                    metrics = metrics,
                    phoneInput = phoneInput,
                    otpInput = otpInput,
                    onPhoneChange = { phoneInput = it },
                    onOtpChange = { otpInput = it },
                    onSendOtp = onSendOtp,
                    onVerifyOtp = onVerifyOtp,
                    onEditPhone = {
                        otpInput = ""
                        onEditPhone()
                    },
                    ctaGradient = ctaGradient,
                    cardBorderBrush = cardBorderBrush
                )

                Spacer(modifier = Modifier.height(16.dp))

                TrustBadgesSection(useFlow = metrics.isSmallPhone)

                Spacer(modifier = Modifier.height(16.dp))

                TermsFooter()
            }
        }
    }
}

@Composable
private fun BrandPill() {
    val colorScheme = MaterialTheme.colorScheme
    val extras = LetsConnectThemeExtras.colors
    Surface(
        shape = RoundedCornerShape(50),
        color = colorScheme.surface.copy(alpha = 0.92f),
        border = BorderStroke(1.dp, colorScheme.outlineVariant)
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 14.dp, vertical = 7.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Box(
                modifier = Modifier
                    .size(8.dp)
                    .clip(CircleShape)
                    .background(extras.onlineGreen)
            )
            Spacer(modifier = Modifier.width(8.dp))
            Text(
                text = "LetsConnect · Live Audio Companionship",
                style = MaterialTheme.typography.labelMedium,
                color = colorScheme.onSurface,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
        }
    }
}

@Composable
private fun LoginHeadlineBlock(metrics: AdaptiveMetrics) {
    val colorScheme = MaterialTheme.colorScheme
    val headlineSize = when {
        metrics.isShortHeight -> 26.sp
        metrics.isSmallPhone -> 28.sp
        metrics.isExpanded -> 36.sp
        else -> 32.sp
    }

    Text(
        text = "Real Voices.",
        style = MaterialTheme.typography.displaySmall.copy(fontSize = headlineSize, lineHeight = headlineSize * 1.15f),
        color = colorScheme.onBackground,
        textAlign = TextAlign.Center
    )
    Text(
        text = "Zero Judgment.",
        style = MaterialTheme.typography.displaySmall.copy(
            fontSize = headlineSize,
            lineHeight = headlineSize * 1.15f,
            brush = Brush.horizontalGradient(
                listOf(colorScheme.primary, colorScheme.tertiary, colorScheme.secondary)
            )
        ),
        textAlign = TextAlign.Center
    )

    Spacer(modifier = Modifier.height(8.dp))

    Text(
        text = stringResource(id = R.string.login_subtitle),
        style = MaterialTheme.typography.bodyMedium,
        color = colorScheme.onSurfaceVariant,
        textAlign = TextAlign.Center,
        modifier = Modifier.padding(horizontal = 8.dp)
    )
}

@Composable
private fun AuthCard(
    uiState: LetsConnectUiState,
    metrics: AdaptiveMetrics,
    phoneInput: String,
    otpInput: String,
    onPhoneChange: (String) -> Unit,
    onOtpChange: (String) -> Unit,
    onSendOtp: (String) -> Unit,
    onVerifyOtp: (String, String) -> Unit,
    onEditPhone: () -> Unit,
    ctaGradient: Brush,
    cardBorderBrush: Brush
) {
    val colorScheme = MaterialTheme.colorScheme
    val innerPad = if (metrics.isSmallPhone) 16.dp else 20.dp
    val otpBoxHeight = if (metrics.isSmallPhone) 48.dp else 54.dp
    val otpGap = if (metrics.isSmallPhone) 6.dp else 8.dp

    Surface(
        shape = RoundedCornerShape(28.dp),
        color = colorScheme.surface.copy(alpha = 0.92f),
        border = BorderStroke(1.2.dp, cardBorderBrush),
        shadowElevation = 12.dp,
        modifier = Modifier.fillMaxWidth()
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(innerPad)
        ) {
            AnimatedContent(
                targetState = uiState.isOtpSent,
                label = "login_card_step"
            ) { isOtpStep ->
                if (!isOtpStep) {
                    Column(modifier = Modifier.fillMaxWidth()) {
                        Text(
                            text = stringResource(id = R.string.enter_mobile_number),
                            style = MaterialTheme.typography.labelLarge,
                            color = colorScheme.onSurface
                        )
                        Spacer(modifier = Modifier.height(10.dp))

                        Surface(
                            shape = RoundedCornerShape(18.dp),
                            color = colorScheme.surfaceVariant,
                            border = BorderStroke(
                                1.2.dp,
                                if (phoneInput.length == 10) colorScheme.secondary
                                else colorScheme.outlineVariant
                            ),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(
                                        horizontal = if (metrics.isSmallPhone) 10.dp else 14.dp,
                                        vertical = 14.dp
                                    ),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Surface(
                                    shape = RoundedCornerShape(10.dp),
                                    color = colorScheme.surface
                                ) {
                                    Text(
                                        text = "🇮🇳  +91",
                                        style = MaterialTheme.typography.titleSmall,
                                        color = colorScheme.onSurface,
                                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp)
                                    )
                                }
                                Spacer(modifier = Modifier.width(if (metrics.isSmallPhone) 8.dp else 12.dp))
                                Box(modifier = Modifier.weight(1f)) {
                                    val phoneTextStyle = if (metrics.isSmallPhone) {
                                        MaterialTheme.typography.titleMedium
                                    } else {
                                        MaterialTheme.typography.titleLarge
                                    }
                                    if (phoneInput.isEmpty()) {
                                        Text(
                                            text = "98765 43210",
                                            style = phoneTextStyle,
                                            color = colorScheme.onSurfaceVariant.copy(alpha = 0.45f),
                                            maxLines = 1
                                        )
                                    }
                                    BasicTextField(
                                        value = phoneInput,
                                        onValueChange = { updated ->
                                            onPhoneChange(updated.filter { it.isDigit() }.take(10))
                                        },
                                        singleLine = true,
                                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                                        textStyle = phoneTextStyle.copy(
                                            color = colorScheme.onSurface,
                                            letterSpacing = if (metrics.isSmallPhone) 1.sp else 1.5.sp
                                        ),
                                        cursorBrush = SolidColor(colorScheme.primary),
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .testTag("phone_number_input")
                                    )
                                }
                            }
                        }

                        Spacer(modifier = Modifier.height(18.dp))

                        GradientPrimaryButton(
                            label = stringResource(id = R.string.get_verification_code),
                            isLoading = uiState.isAuthLoading,
                            gradient = ctaGradient,
                            testTag = "send_otp_button",
                            onClick = { onSendOtp(phoneInput) }
                        )
                    }
                } else {
                    Column(modifier = Modifier.fillMaxWidth()) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = stringResource(id = R.string.enter_otp_label),
                                    style = MaterialTheme.typography.titleMedium,
                                    color = colorScheme.onSurface,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                                Text(
                                    text = "Sent to +91 $phoneInput",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = colorScheme.onSurfaceVariant,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                            TextButton(
                                onClick = onEditPhone,
                                modifier = Modifier.testTag("edit_phone_button")
                            ) {
                                Text(
                                    text = stringResource(id = R.string.edit_number),
                                    color = colorScheme.secondary
                                )
                            }
                        }

                        Spacer(modifier = Modifier.height(14.dp))

                        BasicTextField(
                            value = otpInput,
                            onValueChange = { updated ->
                                onOtpChange(updated.filter { it.isDigit() }.take(6))
                            },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                            textStyle = TextStyle(color = Color.Transparent),
                            cursorBrush = SolidColor(Color.Transparent),
                            modifier = Modifier
                                .fillMaxWidth()
                                .testTag("otp_input"),
                            decorationBox = {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.spacedBy(otpGap)
                                ) {
                                    repeat(6) { index ->
                                        val char = otpInput.getOrNull(index)?.toString().orEmpty()
                                        val isFocused = otpInput.length == index
                                        Surface(
                                            shape = RoundedCornerShape(14.dp),
                                            color = colorScheme.surfaceVariant,
                                            border = BorderStroke(
                                                width = if (isFocused || char.isNotEmpty()) 1.5.dp else 1.dp,
                                                color = when {
                                                    isFocused -> colorScheme.secondary
                                                    char.isNotEmpty() -> colorScheme.primary
                                                    else -> colorScheme.outline.copy(alpha = 0.5f)
                                                }
                                            ),
                                            modifier = Modifier
                                                .weight(1f)
                                                .height(otpBoxHeight)
                                        ) {
                                            Box(contentAlignment = Alignment.Center) {
                                                Text(
                                                    text = char.ifEmpty { "•" },
                                                    style = if (metrics.isSmallPhone) {
                                                        MaterialTheme.typography.titleLarge
                                                    } else {
                                                        MaterialTheme.typography.headlineSmall
                                                    },
                                                    color = if (char.isNotEmpty()) colorScheme.onSurface
                                                    else colorScheme.onSurfaceVariant.copy(alpha = 0.35f)
                                                )
                                            }
                                        }
                                    }
                                }
                            }
                        )

                        Spacer(modifier = Modifier.height(12.dp))

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = "Didn't receive code?",
                                style = MaterialTheme.typography.bodySmall,
                                color = colorScheme.onSurfaceVariant
                            )
                            if (uiState.resendCountdownSec > 0) {
                                Text(
                                    text = "Resend in ${uiState.resendCountdownSec}s",
                                    style = MaterialTheme.typography.labelMedium,
                                    color = colorScheme.onSurfaceVariant
                                )
                            } else {
                                Text(
                                    text = stringResource(id = R.string.resend_otp),
                                    style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.Bold),
                                    color = colorScheme.secondary,
                                    modifier = Modifier
                                        .clickable { onSendOtp(phoneInput) }
                                        .padding(vertical = 8.dp, horizontal = 4.dp)
                                        .testTag("resend_otp_button")
                                )
                            }
                        }

                        Spacer(modifier = Modifier.height(16.dp))

                        GradientPrimaryButton(
                            label = stringResource(id = R.string.verify_and_continue),
                            isLoading = uiState.isAuthLoading,
                            gradient = ctaGradient,
                            testTag = "verify_otp_button",
                            onClick = { onVerifyOtp(phoneInput, otpInput) }
                        )
                    }
                }
            }

            if (uiState.authError != null) {
                Spacer(modifier = Modifier.height(10.dp))
                Text(
                    text = uiState.authError,
                    style = MaterialTheme.typography.bodySmall,
                    color = colorScheme.error
                )
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun TrustBadgesSection(useFlow: Boolean) {
    if (useFlow) {
        FlowRow(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp, Alignment.CenterHorizontally),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            TrustMiniPill(icon = Icons.Rounded.Headphones, label = "Audio Only")
            TrustMiniPill(icon = Icons.Rounded.FaceRetouchingNatural, label = "3D Avatars")
            TrustMiniPill(icon = Icons.Rounded.VerifiedUser, label = "100% Safe")
        }
    } else {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            TrustMiniPill(
                icon = Icons.Rounded.Headphones,
                label = "Audio Only",
                modifier = Modifier.weight(1f)
            )
            TrustMiniPill(
                icon = Icons.Rounded.FaceRetouchingNatural,
                label = "3D Avatars",
                modifier = Modifier.weight(1f)
            )
            TrustMiniPill(
                icon = Icons.Rounded.VerifiedUser,
                label = "100% Safe",
                modifier = Modifier.weight(1f)
            )
        }
    }
}

@Composable
private fun TermsFooter() {
    val colorScheme = MaterialTheme.colorScheme
    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.Center,
        modifier = Modifier.padding(horizontal = 8.dp)
    ) {
        Icon(
            imageVector = Icons.Rounded.Lock,
            contentDescription = null,
            tint = colorScheme.onSurfaceVariant,
            modifier = Modifier.size(13.dp)
        )
        Spacer(modifier = Modifier.width(6.dp))
        Text(
            text = stringResource(id = R.string.terms_note),
            style = MaterialTheme.typography.bodySmall,
            color = colorScheme.onSurfaceVariant,
            textAlign = TextAlign.Center
        )
    }
}

@Composable
private fun CompanionHeroConstellation(
    compact: Boolean,
    availableWidth: Dp
) {
    val colorScheme = MaterialTheme.colorScheme
    val extras = LetsConnectThemeExtras.colors
    val transition = rememberInfiniteTransition(label = "hero_float")
    val pulseScale by transition.animateFloat(
        initialValue = 0.96f,
        targetValue = 1.08f,
        animationSpec = infiniteRepeatable(
            animation = tween(2000, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "pulse_scale"
    )
    val floatY by transition.animateFloat(
        initialValue = -5f,
        targetValue = 5f,
        animationSpec = infiniteRepeatable(
            animation = tween(2400, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "float_y"
    )

    // Dynamically scale constellation orbit so avatars never clip on narrow screens or short landscape heights
    val widthScale = (availableWidth.value / 330f).coerceIn(0.76f, 1.08f)
    val scale = if (compact) (widthScale * 0.85f).coerceIn(0.72f, 0.92f) else widthScale
    val containerHeight = (176f * scale).dp
    val outerRingSize = (152f * scale).dp
    val innerRingSize = (110f * scale).dp
    val emblemSize = (72f * scale).dp
    val orbitX1 = (104f * scale).coerceAtMost(((availableWidth.value / 2f) - 34f).coerceAtLeast(68f))
    val orbitX2 = (78f * scale).coerceAtMost(((availableWidth.value / 2f) - 30f).coerceAtLeast(54f))

    Box(
        modifier = Modifier
            .fillMaxWidth()
            .height(containerHeight),
        contentAlignment = Alignment.Center
    ) {
        Box(
            modifier = Modifier
                .size(outerRingSize)
                .scale(pulseScale)
                .clip(CircleShape)
                .border(1.dp, colorScheme.secondary.copy(alpha = 0.28f), CircleShape)
        )
        Box(
            modifier = Modifier
                .size(innerRingSize)
                .clip(CircleShape)
                .background(colorScheme.primary.copy(alpha = 0.16f))
                .border(1.dp, colorScheme.primary.copy(alpha = 0.45f), CircleShape)
        )

        Surface(
            shape = CircleShape,
            border = BorderStroke(
                2.5.dp,
                Brush.linearGradient(listOf(colorScheme.primary, colorScheme.tertiary, colorScheme.secondary))
            ),
            shadowElevation = 14.dp,
            modifier = Modifier.size(emblemSize)
        ) {
            Image(
                painter = painterResource(id = R.drawable.ic_letsconnect_logo_1797259780292),
                contentDescription = stringResource(id = R.string.app_name),
                contentScale = ContentScale.Crop
            )
        }

        FloatingAvatarNode(
            avatarRes = R.drawable.img_avatar_ananya_1797259779196,
            size = (56f * scale).dp,
            ringColor = colorScheme.primary,
            onlineDotColor = extras.onlineGreen,
            modifier = Modifier.offset(x = (-orbitX1).dp, y = ((-24f * scale) + floatY).dp)
        )
        FloatingAvatarNode(
            avatarRes = R.drawable.img_avatar_kabir_1797259777743,
            size = (54f * scale).dp,
            ringColor = colorScheme.secondary,
            onlineDotColor = extras.onlineGreen,
            modifier = Modifier.offset(x = orbitX1.dp, y = ((-20f * scale) - floatY).dp)
        )
        FloatingAvatarNode(
            avatarRes = R.drawable.img_avatar_meera_1797259779094,
            size = (48f * scale).dp,
            ringColor = colorScheme.tertiary,
            onlineDotColor = extras.onlineGreen,
            modifier = Modifier.offset(x = (-orbitX2).dp, y = ((46f * scale) - floatY).dp)
        )
        FloatingAvatarNode(
            avatarRes = R.drawable.img_avatar_rohan_1797259798212,
            size = (48f * scale).dp,
            ringColor = extras.coinGold,
            onlineDotColor = extras.onlineGreen,
            modifier = Modifier.offset(x = orbitX2.dp, y = ((44f * scale) + floatY).dp)
        )
    }
}

@Composable
private fun FloatingAvatarNode(
    @DrawableRes avatarRes: Int,
    size: Dp,
    ringColor: Color,
    onlineDotColor: Color,
    modifier: Modifier = Modifier
) {
    val surfaceColor = MaterialTheme.colorScheme.background
    Box(modifier = modifier.size(size)) {
        Image(
            painter = painterResource(id = avatarRes),
            contentDescription = null,
            contentScale = ContentScale.Crop,
            modifier = Modifier
                .fillMaxSize()
                .clip(CircleShape)
                .border(2.dp, ringColor.copy(alpha = 0.85f), CircleShape)
        )
        Box(
            modifier = Modifier
                .size(12.dp)
                .align(Alignment.BottomEnd)
                .clip(CircleShape)
                .background(onlineDotColor)
                .border(2.dp, surfaceColor, CircleShape)
        )
    }
}

@Composable
private fun GradientPrimaryButton(
    label: String,
    isLoading: Boolean,
    gradient: Brush,
    testTag: String,
    onClick: () -> Unit
) {
    val colorScheme = MaterialTheme.colorScheme
    Button(
        onClick = onClick,
        enabled = !isLoading,
        contentPadding = PaddingValues(0.dp),
        colors = ButtonDefaults.buttonColors(containerColor = Color.Transparent),
        shape = RoundedCornerShape(18.dp),
        modifier = Modifier
            .fillMaxWidth()
            .height(54.dp)
            .testTag(testTag)
    ) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(gradient, RoundedCornerShape(18.dp))
                .padding(horizontal = 16.dp),
            contentAlignment = Alignment.Center
        ) {
            if (isLoading) {
                CircularProgressIndicator(
                    modifier = Modifier.size(22.dp),
                    strokeWidth = 2.5.dp,
                    color = colorScheme.onPrimary
                )
            } else {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.Center
                ) {
                    Text(
                        text = label,
                        style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                        color = colorScheme.onPrimary,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Icon(
                        imageVector = Icons.AutoMirrored.Rounded.ArrowForward,
                        contentDescription = null,
                        tint = colorScheme.onPrimary,
                        modifier = Modifier.size(19.dp)
                    )
                }
            }
        }
    }
}

@Composable
private fun TrustMiniPill(
    icon: ImageVector,
    label: String,
    modifier: Modifier = Modifier
) {
    val colorScheme = MaterialTheme.colorScheme
    Surface(
        shape = RoundedCornerShape(14.dp),
        color = colorScheme.surface.copy(alpha = 0.9f),
        border = BorderStroke(1.dp, colorScheme.outlineVariant),
        modifier = modifier
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 10.dp, vertical = 9.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.Center
        ) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = colorScheme.secondary,
                modifier = Modifier.size(15.dp)
            )
            Spacer(modifier = Modifier.width(5.dp))
            Text(
                text = label,
                style = MaterialTheme.typography.labelSmall,
                color = colorScheme.onSurfaceVariant,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
        }
    }
}
