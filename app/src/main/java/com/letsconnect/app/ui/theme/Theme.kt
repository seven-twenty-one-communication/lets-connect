package com.letsconnect.app.ui.theme

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

@Immutable
data class LetsConnectExtendedColors(
    val coinGold: Color = CoinAmber,
    val onCoinGold: Color = OnCoinAmber,
    val coinGoldContainer: Color = CoinAmberContainer,
    val onCoinGoldContainer: Color = OnCoinAmberContainer,
    val onlineGreen: Color = StatusOnline,
    val onlineGreenContainer: Color = StatusOnlineContainer,
    val onOnlineGreenContainer: Color = StatusOnOnlineContainer,
    val busyRed: Color = StatusBusy,
    val offlineSlate: Color = StatusOffline,
    val surfaceLowest: Color = MidnightSurfaceLowest,
    val surfaceElevated: Color = MidnightSurfaceElevated,
    val textMuted: Color = TextMuted
)

val LocalExtendedColors = staticCompositionLocalOf { LetsConnectExtendedColors() }

private val LetsConnectDarkColorScheme = darkColorScheme(
    primary = BrandHotPink,
    onPrimary = Color.White,
    primaryContainer = BrandHotPinkContainer,
    onPrimaryContainer = Color.White,
    secondary = BrandElectricCyan,
    onSecondary = MidnightBg,
    secondaryContainer = BrandCyanContainer,
    onSecondaryContainer = BrandOnCyanContainer,
    tertiary = BrandViolet,
    onTertiary = Color.White,
    tertiaryContainer = BrandVioletContainer,
    onTertiaryContainer = BrandOnVioletContainer,
    background = MidnightBg,
    onBackground = TextPrimary,
    surface = MidnightSurface,
    onSurface = TextPrimary,
    surfaceVariant = MidnightSurfaceVariant,
    onSurfaceVariant = TextSecondary,
    outline = MidnightOutline,
    outlineVariant = MidnightOutlineVariant,
    error = StatusBusy,
    onError = Color.White,
    errorContainer = StatusBusyContainer,
    onErrorContainer = Color(0xFFFFE4E6)
)

private val LetsConnectShapes = Shapes(
    small = RoundedCornerShape(8.dp),
    medium = RoundedCornerShape(16.dp),
    large = RoundedCornerShape(24.dp),
    extraLarge = RoundedCornerShape(28.dp)
)

@Composable
fun LetsConnectTheme(
    content: @Composable () -> Unit
) {
    val extendedColors = LetsConnectExtendedColors()
    CompositionLocalProvider(LocalExtendedColors provides extendedColors) {
        MaterialTheme(
            colorScheme = LetsConnectDarkColorScheme,
            typography = LetsConnectTypography,
            shapes = LetsConnectShapes,
            content = content
        )
    }
}

object LetsConnectThemeExtras {
    val colors: LetsConnectExtendedColors
        @Composable get() = LocalExtendedColors.current
}
