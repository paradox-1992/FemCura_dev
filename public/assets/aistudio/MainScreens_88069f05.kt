package com.femcura.app.screens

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
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material.icons.filled.Diamond
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.WaterDrop
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.navigation.NavController
import com.femcura.app.data.DummyData
import com.femcura.app.R
import com.femcura.app.navigation.Routes
import com.femcura.app.ui.components.ArticleCard
import com.femcura.app.ui.components.CycleRing
import com.femcura.app.ui.components.FemCuraCard
import com.femcura.app.ui.components.GradientButton
import com.femcura.app.ui.components.FemCuraImage
import com.femcura.app.ui.components.ScreenBody
import com.femcura.app.ui.components.ScreenHeader
import com.femcura.app.ui.components.SectionHeader
import com.femcura.app.ui.components.StatCard
import com.femcura.app.ui.components.SymptomChip
import com.femcura.app.ui.theme.BrandGradient
import com.femcura.app.ui.theme.BrandViolet
import com.femcura.app.ui.theme.LocalFemCuraColors
import com.femcura.app.ui.theme.PhaseFertile
import com.femcura.app.ui.theme.PhaseLuteal
import com.femcura.app.ui.theme.PhaseOvulation
import com.femcura.app.ui.theme.PhasePeriod

@Composable
private fun TopBar(nav: NavController, greeting: String) {
    val colors = LocalFemCuraColors.current
    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
        Column(Modifier.weight(1f)) {
            Text(greeting, style = MaterialTheme.typography.headlineSmall, color = colors.textPrimary, maxLines = 2, overflow = TextOverflow.Ellipsis)
            Text(DummyData.TODAY_LABEL, style = MaterialTheme.typography.bodySmall, color = colors.textSecondary)
        }
        IconCircle(Icons.Filled.Diamond, "FemCura+") { nav.navigate(Routes.PAYWALL) }
        Spacer(Modifier.width(8.dp))
        IconCircle(Icons.Filled.Notifications, "Notifications") { nav.navigate(Routes.NOTIFICATIONS) }
        Spacer(Modifier.width(8.dp))
        IconCircle(Icons.Filled.Settings, "Settings") { nav.navigate(Routes.SETTINGS) }
    }
}

@Composable
private fun IconCircle(icon: androidx.compose.ui.graphics.vector.ImageVector, desc: String, onClick: () -> Unit) {
    val colors = LocalFemCuraColors.current
    Box(
        Modifier.size(42.dp).clip(CircleShape).background(colors.surface)
            .border(1.dp, colors.border, CircleShape).clickable { onClick() },
        contentAlignment = Alignment.Center
    ) {
        Icon(icon, contentDescription = desc, tint = colors.textPrimary, modifier = Modifier.size(20.dp))
    }
}

@Composable
fun HomeScreen(nav: NavController) {
    val colors = LocalFemCuraColors.current
    ScreenBody(bottomPadding = 110.dp) {
        TopBar(nav, "Hello, Ayesha")
        // Cycle hero card
        Box(
            Modifier.fillMaxWidth().clip(RoundedCornerShape(24.dp)).background(BrandGradient)
                .padding(20.dp)
        ) {
            Column {
                Text(DummyData.PHASE_LABEL, style = MaterialTheme.typography.labelMedium, color = Color.White.copy(alpha = 0.85f))
                Spacer(Modifier.height(4.dp))
                Text(
                    DummyData.NEXT_PERIOD_IN,
                    style = MaterialTheme.typography.headlineLarge,
                    color = Color.White,
                    maxLines = 2, overflow = TextOverflow.Ellipsis
                )
                Spacer(Modifier.height(4.dp))
                Text(
                    "Cycle day ${DummyData.CYCLE_DAY} of ${DummyData.CYCLE_LENGTH} · Next period ${DummyData.NEXT_PERIOD}",
                    style = MaterialTheme.typography.bodyMedium,
                    color = Color.White.copy(alpha = 0.9f)
                )
                Spacer(Modifier.height(14.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf("Ovulation ${DummyData.OVULATION}", "Fertile ${DummyData.FERTILE_WINDOW}").forEach { chip ->
                        Box(
                            Modifier.clip(RoundedCornerShape(99.dp))
                                .background(Color.White.copy(alpha = 0.22f))
                                .padding(horizontal = 12.dp, vertical = 6.dp)
                        ) {
                            Text(chip, style = MaterialTheme.typography.labelSmall, color = Color.White, maxLines = 1)
                        }
                    }
                }
            }
        }
        GradientButton("Log Symptoms", trailingIcon = Icons.Filled.Edit, onClick = { nav.navigate(Routes.LOG_SYMPTOMS) })

        SectionHeader("Tip of the day", onSeeAll = { nav.navigate(Routes.INSIGHTS) })
        FemCuraCard(onClick = { nav.navigate(Routes.TIP_DETAIL) }) {
            Column {
                FemCuraImage(imageRes = R.drawable.img_daily_tip, height = 130.dp, contentDescription = "Daily tip")
                Spacer(Modifier.height(12.dp))
                Text(
                    "Gentle movement eases luteal-phase fatigue",
                    style = MaterialTheme.typography.titleMedium,
                    color = colors.textPrimary,
                    maxLines = 2, overflow = TextOverflow.Ellipsis
                )
                Text(
                    "A 20-minute walk today can lift mood and sleep quality tonight.",
                    style = MaterialTheme.typography.bodySmall,
                    color = colors.textSecondary,
                    maxLines = 2, overflow = TextOverflow.Ellipsis
                )
            }
        }

        SectionHeader("Nutrition", onSeeAll = { nav.navigate(Routes.NUTRITION) })
        FemCuraCard {
            Column {
                Text(
                    "Eat for your luteal phase",
                    style = MaterialTheme.typography.titleMedium,
                    color = colors.textPrimary,
                    maxLines = 2, overflow = TextOverflow.Ellipsis
                )
                Text(
                    "Target ${DummyData.CALORIE_TARGET} kcal · ${DummyData.CALORIES_EATEN} kcal logged today",
                    style = MaterialTheme.typography.bodySmall,
                    color = colors.textSecondary
                )
                Spacer(Modifier.height(12.dp))
                GradientButton("Start Logging", trailingIcon = null, onClick = { nav.navigate(Routes.NUTRITION_ONBOARDING) })
            }
        }

        SectionHeader("For you", onSeeAll = { nav.navigate(Routes.INSIGHTS) })
        LazyRow(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            items(DummyData.articles.take(5)) { article ->
                ArticleCard(article.title, article.category, article.readTime, onClick = { nav.navigate(Routes.ARTICLE_DETAIL) }, imageRes = article.imageRes)
            }
        }
    }
}

@Composable
fun PeriodsScreen(nav: NavController) {
    val colors = LocalFemCuraColors.current
    ScreenBody(bottomPadding = 110.dp) {
        TopBar(nav, "Periods")
        FemCuraCard {
            Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.fillMaxWidth()) {
                CycleRing(
                    centerTitle = DummyData.NEXT_PERIOD_IN,
                    centerSub = "${DummyData.PHASE_LABEL} · Day ${DummyData.CYCLE_DAY}",
                    progress = DummyData.CYCLE_DAY.toFloat() / DummyData.CYCLE_LENGTH
                )
                Spacer(Modifier.height(8.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                    LegendDot(PhasePeriod, "Period")
                    LegendDot(PhaseFertile, "Fertile")
                    LegendDot(PhaseOvulation, "Ovulation")
                    LegendDot(PhaseLuteal, "Luteal")
                }
            }
        }
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            StatCard("Last period", DummyData.LAST_PERIOD, Modifier.weight(1f))
            StatCard("Cycle length", "${DummyData.CYCLE_LENGTH} days", Modifier.weight(1f))
        }
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            StatCard("Next period", DummyData.NEXT_PERIOD, Modifier.weight(1f))
            StatCard("Ovulation", DummyData.OVULATION, Modifier.weight(1f))
        }
        GradientButton("Log Symptoms", trailingIcon = Icons.Filled.Edit, onClick = { nav.navigate(Routes.LOG_SYMPTOMS) })

        SectionHeader("Today's symptoms")
        val todays = listOf("Cramps", "Fatigue", "Mood swings", "Cravings", "Bloating", "Headache")
        todays.chunked(3).forEach { row ->
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                row.forEach { s ->
                    SymptomChip(s, selected = s == "Fatigue", onClick = { nav.navigate(Routes.LOG_SYMPTOMS) }, modifier = Modifier.weight(1f))
                }
            }
        }

        SectionHeader("Cycle Analysis", onSeeAll = { nav.navigate(Routes.CYCLE_ANALYSIS) })
        FemCuraCard(onClick = { nav.navigate(Routes.CYCLE_ANALYSIS) }) {
            Column {
                Text("Your cycles are regular", style = MaterialTheme.typography.titleMedium, color = colors.textPrimary, maxLines = 2, overflow = TextOverflow.Ellipsis)
                Text(
                    "Average cycle ${DummyData.CYCLE_LENGTH} days · Average period 5 days",
                    style = MaterialTheme.typography.bodySmall, color = colors.textSecondary
                )
            }
        }
        GradientButton("Log Previous Cycle", trailingIcon = Icons.Filled.CalendarMonth, onClick = { nav.navigate(Routes.LOG_PREVIOUS_CYCLE) })
        GradientButton("Open Calendar", trailingIcon = Icons.Filled.CalendarMonth, onClick = { nav.navigate(Routes.CALENDAR) })
    }
}

@Composable
private fun LegendDot(color: Color, label: String) {
    val colors = LocalFemCuraColors.current
    Row(verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.size(10.dp).clip(CircleShape).background(color))
        Spacer(Modifier.width(5.dp))
        Text(label, style = MaterialTheme.typography.labelSmall, color = colors.textSecondary, maxLines = 1)
    }
}

/** Day cell color logic shared by Calendar / Edit dates (board data). */
private fun dayColor(day: Int): Color? = when (day) {
    in 22..26 -> PhasePeriod      // predicted period 22-26 Dec
    16 -> PhaseLuteal             // today
    in 31..31 -> PhaseFertile     // fertile starts 31 Dec
    else -> null
}

@Composable
fun CalendarScreen(nav: NavController) {
    val colors = LocalFemCuraColors.current
    var selected by remember { mutableIntStateOf(16) }
    ScreenBody {
        ScreenHeader("Calendar", onBack = { nav.popBackStack() })
        FemCuraCard {
            Column {
                Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                    Text("December 2026", style = MaterialTheme.typography.titleMedium, color = colors.textPrimary, modifier = Modifier.weight(1f))
                    Row(
                        Modifier.clip(RoundedCornerShape(12.dp)).clickable { nav.navigate(Routes.EDIT_PERIOD_DATES) }.padding(6.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Icon(Icons.Filled.Edit, contentDescription = null, tint = BrandViolet, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("Edit dates", style = MaterialTheme.typography.labelMedium, color = BrandViolet)
                    }
                }
                Spacer(Modifier.height(12.dp))
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    listOf("S", "M", "T", "W", "T", "F", "S").forEach {
                        Box(Modifier.size(40.dp), contentAlignment = Alignment.Center) {
                            Text(it, style = MaterialTheme.typography.labelSmall, color = colors.textSecondary)
                        }
                    }
                }
                (1..31).chunked(7).forEach { week ->
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        week.forEach { day ->
                            val phase = dayColor(day)
                            val isSel = day == selected
                            Box(
                                Modifier.size(40.dp).clip(CircleShape)
                                    .background(
                                        when {
                                            isSel -> BrandGradient
                                            phase != null -> Brush.linearGradient(listOf(phase.copy(alpha = 0.22f), phase.copy(alpha = 0.22f)))
                                            else -> Brush.linearGradient(listOf(Color.Transparent, Color.Transparent))
                                        }
                                    )
                                    .clickable { selected = day },
                                contentAlignment = Alignment.Center
                            ) {
                                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                    Text(
                                        day.toString(),
                                        style = MaterialTheme.typography.bodyMedium,
                                        color = if (isSel) Color.White else colors.textPrimary,
                                        fontWeight = if (day == 16 || isSel) FontWeight.Bold else FontWeight.Normal
                                    )
                                    if (phase != null && !isSel) {
                                        Box(Modifier.size(5.dp).clip(CircleShape).background(phase))
                                    }
                                }
                            }
                        }
                        repeat(7 - week.size) { Spacer(Modifier.size(40.dp)) }
                    }
                    Spacer(Modifier.height(6.dp))
                }
                Spacer(Modifier.height(8.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                    LegendDot(PhasePeriod, "Period")
                    LegendDot(PhaseFertile, "Fertile")
                    LegendDot(PhaseLuteal, "Today")
                }
            }
        }
        FemCuraCard {
            Column {
                Text("$selected Dec · ${DummyData.PHASE_LABEL}", style = MaterialTheme.typography.titleMedium, color = colors.textPrimary, maxLines = 2, overflow = TextOverflow.Ellipsis)
                Text(
                    "Cycle day ${DummyData.CYCLE_DAY}. Energy may dip today — plan gentle movement and early sleep.",
                    style = MaterialTheme.typography.bodySmall, color = colors.textSecondary
                )
                Spacer(Modifier.height(12.dp))
                GradientButton("Log Symptoms", trailingIcon = Icons.Filled.Edit, onClick = { nav.navigate(Routes.LOG_SYMPTOMS) })
            }
        }
    }
}

@Composable
fun EditPeriodDatesScreen(nav: NavController) {
    val colors = LocalFemCuraColors.current
    var start by remember { mutableIntStateOf(22) }
    var end by remember { mutableIntStateOf(26) }
    ScreenBody {
        ScreenHeader("Edit Period Dates", onBack = { nav.popBackStack() })
        Text(
            "Tap the first and last day of your period.",
            style = MaterialTheme.typography.bodyLarge, color = colors.textSecondary
        )
        FemCuraCard {
            Column {
                Text("December 2026", style = MaterialTheme.typography.titleMedium, color = colors.textPrimary)
                Spacer(Modifier.height(12.dp))
                (1..31).chunked(7).forEach { week ->
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        week.forEach { day ->
                            val inRange = day in start..end
                            Box(
                                Modifier.size(40.dp).clip(CircleShape)
                                    .background(
                                        if (inRange) Brush.linearGradient(listOf(PhasePeriod, PhasePeriod))
                                        else Brush.linearGradient(listOf(Color.Transparent, Color.Transparent))
                                    )
                                    .clickable {
                                        if (day < start || day > end) { start = day; end = day + 4 }
                                        else end = day
                                    },
                                contentAlignment = Alignment.Center
                            ) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    if (inRange) Icon(Icons.Filled.WaterDrop, contentDescription = null, tint = Color.White, modifier = Modifier.size(11.dp))
                                    Text(
                                        day.toString(),
                                        style = MaterialTheme.typography.bodyMedium,
                                        color = if (inRange) Color.White else colors.textPrimary,
                                        fontWeight = if (inRange) FontWeight.Bold else FontWeight.Normal
                                    )
                                }
                            }
                        }
                        repeat(7 - week.size) { Spacer(Modifier.size(40.dp)) }
                    }
                    Spacer(Modifier.height(6.dp))
                }
            }
        }
        GradientButton("Save", trailingIcon = null, onClick = { nav.popBackStack() })
    }
}
