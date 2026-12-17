package com.femcura.app.ui.theme

import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color

/**
 * FemCura design tokens — exact values from the approved design board.
 * Do not change without updating the board first (user lock: same UI).
 */

// Brand gradient (bright, approved 2026-12-17): violet -> coral, diagonal.
val BrandViolet = Color(0xFF8357E8)
val BrandCoral = Color(0xFFEA5C36)
val BrandPink = Color(0xFFC44B8F) // gradient mid-stop

val BrandGradient: Brush
    get() = Brush.linearGradient(listOf(BrandViolet, BrandPink, BrandCoral))

// Light theme (DEFAULT — board opens in white/light)
val LightBackground = Color(0xFFF7F4FF) // lavender-white
val LightSurface = Color(0xFFFFFFFF)    // white cards
val LightSurfaceMuted = Color(0xFFF0EAFB)
val LightTextPrimary = Color(0xFF2A1745)   // deep plum
val LightTextSecondary = Color(0xFF6E5F8A)
val LightBorder = Color(0xFFE6DFF5)

// Dark theme (deep plum-navy)
val DarkBackground = Color(0xFF17102B)
val DarkSurface = Color(0xFF241A40)
val DarkSurfaceMuted = Color(0xFF2E2150)
val DarkTextPrimary = Color(0xFFFFFFFF)
val DarkTextSecondary = Color(0xFFC9BEE3)
val DarkBorder = Color(0xFF3A2C5E)

// Cycle phase colors (must stay distinguishable in both themes)
val PhasePeriod = Color(0xFFE63946)     // red/pink
val PhaseFollicular = Color(0xFFFF9E6D) // soft orange
val PhaseFertile = Color(0xFF2BB3A3)    // teal/green
val PhaseOvulation = Color(0xFF1E9E6A)  // green
val PhaseLuteal = Color(0xFF8357E8)     // violet

val SuccessGreen = Color(0xFF2EAB66)
val WarningAmber = Color(0xFFF2A93B)
