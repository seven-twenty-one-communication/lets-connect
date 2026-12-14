package com.letsconnect.app.ui.theme

import androidx.compose.foundation.layout.BoxWithConstraintsScope
import androidx.compose.runtime.Immutable
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/**
 * Container-driven adaptive layout metrics derived from BoxWithConstraints.
 * Responds dynamically to small phones, large phones, foldables, tablets,
 * split-screen multi-window, and portrait/landscape orientation changes.
 */
@Immutable
data class AdaptiveMetrics(
    val maxWidth: Dp,
    val maxHeight: Dp
) {
    val isSmallPhone: Boolean get() = maxWidth < 360.dp
    val isCompact: Boolean get() = maxWidth < 600.dp
    val isMedium: Boolean get() = maxWidth >= 600.dp && maxWidth < 840.dp
    val isExpanded: Boolean get() = maxWidth >= 840.dp
    val isLandscape: Boolean get() = maxWidth > maxHeight
    val isShortHeight: Boolean get() = maxHeight < 520.dp

    /** True when screen width supports a balanced side-by-side two-pane layout. */
    val useTwoPane: Boolean get() = maxWidth >= 700.dp

    /** True when active/incoming call should switch to horizontal stage (phone landscape or tablet). */
    val useHorizontalCallStage: Boolean get() = (isLandscape && isShortHeight) || maxWidth >= 720.dp

    val horizontalPadding: Dp
        get() = when {
            isSmallPhone -> 12.dp
            isCompact -> 16.dp
            isMedium -> 24.dp
            else -> 32.dp
        }

    val verticalPadding: Dp
        get() = when {
            isShortHeight -> 10.dp
            isSmallPhone -> 12.dp
            else -> 16.dp
        }

    val sectionSpacing: Dp
        get() = when {
            isSmallPhone -> 12.dp
            isCompact -> 16.dp
            else -> 20.dp
        }

    val cardPadding: Dp
        get() = when {
            isSmallPhone -> 14.dp
            isCompact -> 16.dp
            else -> 20.dp
        }

    val gridColumns: Int
        get() = when {
            maxWidth >= 1060.dp -> 3
            maxWidth >= 660.dp -> 2
            else -> 1
        }

    val gridMaxWidth: Dp
        get() = when {
            maxWidth >= 1060.dp -> 1200.dp
            maxWidth >= 660.dp -> 1040.dp
            else -> maxWidth
        }

    val formMaxWidth: Dp
        get() = if (useTwoPane) 1040.dp else 640.dp
}

fun BoxWithConstraintsScope.adaptiveMetrics(): AdaptiveMetrics =
    AdaptiveMetrics(maxWidth = maxWidth, maxHeight = maxHeight)
