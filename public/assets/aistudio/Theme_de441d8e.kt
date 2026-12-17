package com.femcura.app.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color

/** Extra FemCura tokens beyond Material3 (muted surface, border, secondary text). */
data class FemCuraColors(
    val background: Color,
    val surface: Color,
    val surfaceMuted: Color,
    val textPrimary: Color,
    val textSecondary: Color,
    val border: Color,
    val isDark: Boolean
)

val LocalFemCuraColors = staticCompositionLocalOf {
    FemCuraColors(
        LightBackground, LightSurface, LightSurfaceMuted,
        LightTextPrimary, LightTextSecondary, LightBorder, isDark = false
    )
}

private val LightScheme = lightColorScheme(
    primary = BrandViolet,
    secondary = BrandCoral,
    background = LightBackground,
    surface = LightSurface,
    onPrimary = Color.White,
    onBackground = LightTextPrimary,
    onSurface = LightTextPrimary,
    outline = LightBorder
)

private val DarkScheme = darkColorScheme(
    primary = BrandViolet,
    secondary = BrandCoral,
    background = DarkBackground,
    surface = DarkSurface,
    onPrimary = Color.White,
    onBackground = DarkTextPrimary,
    onSurface = DarkTextPrimary,
    outline = DarkBorder
)

enum class ThemeMode { LIGHT, DARK, SYSTEM }

/**
 * FemCura theme. DEFAULT IS LIGHT (board rule: white theme by default).
 * App Theme setting can switch to Dark / System.
 */
@Composable
fun FemCuraTheme(
    mode: ThemeMode = ThemeMode.LIGHT,
    content: @Composable () -> Unit
) {
    val dark = when (mode) {
        ThemeMode.LIGHT -> false
        ThemeMode.DARK -> true
        ThemeMode.SYSTEM -> isSystemInDarkTheme()
    }
    val colors = if (dark) {
        FemCuraColors(
            DarkBackground, DarkSurface, DarkSurfaceMuted,
            DarkTextPrimary, DarkTextSecondary, DarkBorder, isDark = true
        )
    } else {
        FemCuraColors(
            LightBackground, LightSurface, LightSurfaceMuted,
            LightTextPrimary, LightTextSecondary, LightBorder, isDark = false
        )
    }
    CompositionLocalProvider(LocalFemCuraColors provides colors) {
        MaterialTheme(
            colorScheme = if (dark) DarkScheme else LightScheme,
            typography = FemCuraTypography,
            content = content
        )
    }
}
