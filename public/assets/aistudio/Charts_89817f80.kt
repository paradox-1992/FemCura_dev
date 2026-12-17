package com.femcura.app.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.BarChart
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Nutrition
import androidx.compose.material.icons.filled.WaterDrop
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.femcura.app.ui.theme.BrandGradient
import com.femcura.app.ui.theme.LocalFemCuraColors
import com.femcura.app.ui.theme.PhaseFertile
import com.femcura.app.ui.theme.PhaseFollicular
import com.femcura.app.ui.theme.PhaseLuteal
import com.femcura.app.ui.theme.PhasePeriod

/**
 * Cycle ring: phase arcs around a center label (board: Periods center ring).
 * progress = cycle day / cycle length.
 */
@Composable
fun CycleRing(
    centerTitle: String,
    centerSub: String,
    progress: Float,
    modifier: Modifier = Modifier,
    size: Dp = 220.dp
) {
    val colors = LocalFemCuraColors.current
    Box(modifier.size(size), contentAlignment = Alignment.Center) {
        Canvas(Modifier.size(size)) {
            val stroke = 18.dp.toPx()
            val inset = stroke / 2
            val arcSize = Size(this.size.width - stroke, this.size.height - stroke)
            val topLeft = Offset(inset, inset)
            // track
            drawArc(
                color = colors.surfaceMuted, startAngle = -90f, sweepAngle = 360f,
                useCenter = false, topLeft = topLeft, size = arcSize,
                style = Stroke(width = stroke, cap = StrokeCap.Round)
            )
            // phase segments (proportions of a 28-day cycle)
            val segments = listOf(
                PhasePeriod to 5f / 28f,
                PhaseFollicular to 7f / 28f,
                PhaseFertile to 6f / 28f,
                PhaseLuteal to 10f / 28f
            )
            var start = -90f
            segments.forEach { (color, fraction) ->
                val sweep = fraction * 360f - 4f
                drawArc(
                    color = color, startAngle = start, sweepAngle = sweep,
                    useCenter = false, topLeft = topLeft, size = arcSize,
                    style = Stroke(width = stroke, cap = StrokeCap.Round)
                )
                start += fraction * 360f
            }
            // today dot
            val angle = Math.toRadians((-90f + progress.coerceIn(0f, 1f) * 360f).toDouble())
            val radius = (this.size.width - stroke) / 2
            val cx = this.size.width / 2 + (radius * Math.cos(angle)).toFloat()
            val cy = this.size.height / 2 + (radius * Math.sin(angle)).toFloat()
            drawCircle(color = Color.White, radius = 11.dp.toPx(), center = Offset(cx, cy))
            drawCircle(color = PhaseLuteal, radius = 7.dp.toPx(), center = Offset(cx, cy))
        }
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text(
                centerTitle,
                style = MaterialTheme.typography.headlineLarge,
                color = colors.textPrimary,
                textAlign = TextAlign.Center,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis,
                modifier = Modifier.padding(horizontal = 36.dp)
            )
            Spacer(Modifier.height(4.dp))
            Text(
                centerSub,
                style = MaterialTheme.typography.bodySmall,
                color = colors.textSecondary,
                textAlign = TextAlign.Center,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis,
                modifier = Modifier.padding(horizontal = 36.dp)
            )
        }
    }
}

/** Simple progress ring (nutrition calories, plan progress). */
@Composable
fun ProgressRing(
    progress: Float,
    centerTitle: String,
    centerSub: String,
    modifier: Modifier = Modifier,
    size: Dp = 170.dp
) {
    val colors = LocalFemCuraColors.current
    Box(modifier.size(size), contentAlignment = Alignment.Center) {
        Canvas(Modifier.size(size)) {
            val stroke = 14.dp.toPx()
            val inset = stroke / 2
            val arcSize = Size(this.size.width - stroke, this.size.height - stroke)
            drawArc(
                color = colors.surfaceMuted, startAngle = -90f, sweepAngle = 360f,
                useCenter = false, topLeft = Offset(inset, inset), size = arcSize,
                style = Stroke(width = stroke, cap = StrokeCap.Round)
            )
            drawArc(
                brush = Brush.linearGradient(listOf(Color(0xFF8357E8), Color(0xFFEA5C36))),
                startAngle = -90f,
                sweepAngle = 360f * progress.coerceIn(0f, 1f),
                useCenter = false, topLeft = Offset(inset, inset), size = arcSize,
                style = Stroke(width = stroke, cap = StrokeCap.Round)
            )
        }
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text(centerTitle, style = MaterialTheme.typography.headlineMedium, color = colors.textPrimary, maxLines = 1)
            Text(centerSub, style = MaterialTheme.typography.bodySmall, color = colors.textSecondary, maxLines = 2, textAlign = TextAlign.Center)
        }
    }
}

/** Macro bar (label, value, fraction). */
@Composable
fun MacroBar(label: String, value: String, fraction: Float, color: Color) {
    val colors = LocalFemCuraColors.current
    Column(Modifier.fillMaxWidth()) {
        Row(Modifier.fillMaxWidth()) {
            Text(label, style = MaterialTheme.typography.labelMedium, color = colors.textPrimary, modifier = Modifier.weight(1f), maxLines = 1)
            Text(value, style = MaterialTheme.typography.labelMedium, color = colors.textSecondary, maxLines = 1)
        }
        Spacer(Modifier.height(6.dp))
        Box(
            Modifier.fillMaxWidth().height(8.dp).clip(RoundedCornerShape(99.dp))
                .background(colors.surfaceMuted)
        ) {
            Box(
                Modifier.fillMaxWidth(fraction.coerceIn(0f, 1f)).height(8.dp)
                    .clip(RoundedCornerShape(99.dp)).background(color)
            )
        }
    }
}

/** Main tabs — board order: Home, Periods, Nutrition, Chat AI, Insights. */
enum class MainTab(val route: String, val label: String, val icon: ImageVector) {
    HOME("home", "Home", Icons.Filled.Home),
    PERIODS("periods", "Periods", Icons.Filled.WaterDrop),
    NUTRITION("nutrition", "Nutrition", Icons.Filled.Nutrition),
    CHAT("chat", "Chat AI", Icons.Filled.AutoAwesome),
    INSIGHTS("insights", "Insights", Icons.Filled.BarChart)
}

/**
 * Floating pill tab bar (board style): floating rounded pill,
 * active tab = gradient pill with icon + label, inactive = icon only.
 */
@Composable
fun FloatingPillTabBar(
    currentRoute: String?,
    onTabSelected: (MainTab) -> Unit,
    modifier: Modifier = Modifier
) {
    val colors = LocalFemCuraColors.current
    Row(
        modifier = modifier
            .fillMaxWidth()
            .padding(horizontal = 20.dp)
            .shadow(10.dp, RoundedCornerShape(99.dp))
            .clip(RoundedCornerShape(99.dp))
            .background(colors.surface)
            .border(1.dp, colors.border, RoundedCornerShape(99.dp))
            .padding(8.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        MainTab.entries.forEach { tab ->
            val selected = currentRoute == tab.route
            Row(
                Modifier
                    .clip(RoundedCornerShape(99.dp))
                    .background(
                        if (selected) BrandGradient
                        else Brush.linearGradient(listOf(Color.Transparent, Color.Transparent))
                    )
                    .clickable { onTabSelected(tab) }
                    .padding(horizontal = if (selected) 16.dp else 12.dp, vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Icon(
                    tab.icon,
                    contentDescription = tab.label,
                    tint = if (selected) Color.White else colors.textSecondary,
                    modifier = Modifier.size(22.dp)
                )
                if (selected) {
                    Spacer(Modifier.width(6.dp))
                    Text(
                        tab.label,
                        style = MaterialTheme.typography.labelMedium,
                        color = Color.White,
                        fontWeight = FontWeight.Bold,
                        maxLines = 1
                    )
                }
            }
        }
    }
}

/** Soft iridescent orb for voice call / Aria (board: not solid). */
@Composable
fun AriaOrb(size: Dp = 180.dp, modifier: Modifier = Modifier) {
    Box(
        modifier = modifier.size(size).clip(CircleShape)
            .background(
                Brush.radialGradient(
                    listOf(
                        Color(0xFFFFD9EC), Color(0xFFC9B8FF),
                        Color(0xFF9FD8FF), Color(0xFFFFC4A3)
                    )
                )
            ),
        contentAlignment = Alignment.Center
    ) {
        Box(
            Modifier.size(size * 0.62f).clip(CircleShape)
                .background(
                    Brush.radialGradient(
                        listOf(Color.White.copy(alpha = 0.85f), Color.White.copy(alpha = 0.15f))
                    )
                )
        )
    }
}
