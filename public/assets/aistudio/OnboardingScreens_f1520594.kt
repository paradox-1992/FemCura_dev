package com.femcura.app.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.navigation.NavController
import com.femcura.app.R
import com.femcura.app.navigation.Routes
import com.femcura.app.ui.components.AppLogo
import com.femcura.app.ui.components.FemCuraCard
import com.femcura.app.ui.components.GradientButton
import com.femcura.app.ui.components.OptionRow
import com.femcura.app.ui.components.PaywallPlanCard
import com.femcura.app.ui.components.FemCuraImage
import com.femcura.app.ui.components.ProgressDots
import com.femcura.app.ui.components.ScreenBody
import com.femcura.app.ui.components.SecondaryButton
import com.femcura.app.ui.theme.BrandGradient
import com.femcura.app.ui.theme.BrandViolet
import com.femcura.app.ui.theme.LocalFemCuraColors
import kotlinx.coroutines.delay

@Composable
fun SplashScreen(nav: NavController) {
    val colors = LocalFemCuraColors.current
    LaunchedEffect(Unit) {
        delay(1600)
        nav.navigate(Routes.WELCOME) { popUpTo(Routes.SPLASH) { inclusive = true } }
    }
    Column(
        Modifier.fillMaxSize().background(colors.background),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        AppLogo(size = 110.dp)
        Spacer(Modifier.height(20.dp))
        Text("FemCura", style = MaterialTheme.typography.displayLarge, color = colors.textPrimary)
        Spacer(Modifier.height(6.dp))
        Text(
            "Care for every cycle.",
            style = MaterialTheme.typography.bodyLarge,
            color = colors.textSecondary
        )
    }
}

@Composable
fun WelcomeScreen(nav: NavController) {
    val colors = LocalFemCuraColors.current
    ScreenBody {
        Spacer(Modifier.height(24.dp))
        FemCuraImage(imageRes = R.drawable.img_onboarding_hero, height = 260.dp, contentDescription = "Welcome")
        Spacer(Modifier.height(12.dp))
        Text(
            "Welcome to FemCura",
            style = MaterialTheme.typography.headlineLarge,
            color = colors.textPrimary,
            maxLines = 2, overflow = TextOverflow.Ellipsis
        )
        Text(
            "Track your period, understand your body, and get caring guidance for every phase — including pregnancy.",
            style = MaterialTheme.typography.bodyLarge,
            color = colors.textSecondary
        )
        Spacer(Modifier.height(16.dp))
        GradientButton("Get Started", onClick = { nav.navigate(Routes.GOAL) })
        SecondaryButton("Log in", onClick = { nav.navigate(Routes.LOGIN) })
        Text(
            "By continuing you agree to our Terms of Use and Privacy Policy.",
            style = MaterialTheme.typography.bodySmall,
            color = colors.textSecondary,
            textAlign = TextAlign.Center,
            modifier = Modifier.fillMaxWidth().clickable { nav.navigate(Routes.TERMS) }
        )
    }
}

@Composable
private fun OnboardingScaffold(
    step: Int,
    title: String,
    subtitle: String,
    buttonText: String = "Continue",
    onNext: () -> Unit,
    content: @Composable () -> Unit
) {
    val colors = LocalFemCuraColors.current
    ScreenBody {
        ProgressDots(total = 6, current = step)
        Spacer(Modifier.height(16.dp))
        Text(title, style = MaterialTheme.typography.headlineLarge, color = colors.textPrimary, maxLines = 2, overflow = TextOverflow.Ellipsis)
        Text(subtitle, style = MaterialTheme.typography.bodyLarge, color = colors.textSecondary)
        Spacer(Modifier.height(12.dp))
        content()
        Spacer(Modifier.height(16.dp))
        GradientButton(buttonText, onClick = onNext)
    }
}

@Composable
fun GoalScreen(nav: NavController) {
    var selected by remember { mutableIntStateOf(0) }
    val goals = listOf(
        "Track my period" to "Predict periods, ovulation and fertile days",
        "Get pregnant" to "Daily pregnancy chance and fertile window",
        "Track my pregnancy" to "Week-by-week baby growth and care",
        "Understand my body" to "Symptoms, mood, sleep and cycle insights"
    )
    OnboardingScaffold(
        step = 0,
        title = "What is your goal?",
        subtitle = "We will personalise FemCura for you.",
        onNext = { nav.navigate(Routes.AGE) }
    ) {
        goals.forEachIndexed { i, (t, s) ->
            OptionRow(t, s, selected = selected == i, onClick = { selected = i })
        }
    }
}

@Composable
fun AgeScreen(nav: NavController) {
    var selected by remember { mutableIntStateOf(2) }
    val ages = listOf("Under 18", "18 - 24", "25 - 34", "35 - 44", "45+")
    OnboardingScaffold(
        step = 1,
        title = "How old are you?",
        subtitle = "Your age helps us give accurate predictions.",
        onNext = { nav.navigate(Routes.LAST_PERIOD) }
    ) {
        ages.forEachIndexed { i, a ->
            OptionRow(a, selected = selected == i, onClick = { selected = i })
        }
    }
}

@Composable
fun LastPeriodScreen(nav: NavController) {
    // December 2026 mini calendar; 24 Nov was last period start (board data).
    var selectedDay by remember { mutableIntStateOf(16) }
    OnboardingScaffold(
        step = 2,
        title = "When did your last period start?",
        subtitle = "Pick the first day of your last period.",
        onNext = { nav.navigate(Routes.PERIOD_LENGTH) }
    ) {
        FemCuraCard {
            Column {
                Text("December 2026", style = MaterialTheme.typography.titleMedium, color = LocalFemCuraColors.current.textPrimary)
                Spacer(Modifier.height(12.dp))
                val days = (1..31).toList()
                days.chunked(7).forEach { week ->
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        week.forEach { day ->
                            val isSel = day == selectedDay
                            Box(
                                Modifier.size(40.dp).clip(CircleShape)
                                    .background(if (isSel) BrandGradient else androidx.compose.ui.graphics.Brush.linearGradient(listOf(Color.Transparent, Color.Transparent)))
                                    .clickable { selectedDay = day },
                                contentAlignment = Alignment.Center
                            ) {
                                Text(
                                    day.toString(),
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = if (isSel) Color.White else LocalFemCuraColors.current.textPrimary,
                                    fontWeight = if (isSel) FontWeight.Bold else FontWeight.Normal
                                )
                            }
                        }
                        repeat(7 - week.size) { Spacer(Modifier.size(40.dp)) }
                    }
                    Spacer(Modifier.height(6.dp))
                }
            }
        }
    }
}

@Composable
fun PeriodLengthScreen(nav: NavController) {
    var selected by remember { mutableIntStateOf(2) }
    val options = listOf("3 days", "4 days", "5 days", "6 days", "7+ days")
    OnboardingScaffold(
        step = 3,
        title = "How long does your period usually last?",
        subtitle = "An average is fine — you can change it later.",
        onNext = { nav.navigate(Routes.CYCLE_LENGTH) }
    ) {
        options.forEachIndexed { i, o ->
            OptionRow(o, selected = selected == i, onClick = { selected = i })
        }
    }
}

@Composable
fun CycleLengthScreen(nav: NavController) {
    var selected by remember { mutableIntStateOf(3) }
    val options = listOf("21 - 24 days", "25 - 27 days", "28 days", "29 - 31 days", "32+ days", "It varies")
    OnboardingScaffold(
        step = 4,
        title = "How long is your cycle?",
        subtitle = "From the first day of one period to the next.",
        onNext = { nav.navigate(Routes.CREATING_PLAN) }
    ) {
        options.forEachIndexed { i, o ->
            OptionRow(o, selected = selected == i, onClick = { selected = i })
        }
    }
}

@Composable
fun CreatingPlanScreen(nav: NavController) {
    val colors = LocalFemCuraColors.current
    LaunchedEffect(Unit) {
        delay(2200)
        nav.navigate(Routes.NOTIFICATION_PERMISSION) {
            popUpTo(Routes.CREATING_PLAN) { inclusive = true }
        }
    }
    Column(
        Modifier.fillMaxSize().background(colors.background).padding(20.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        AppLogo(size = 84.dp)
        Spacer(Modifier.height(24.dp))
        Text("Creating your plan", style = MaterialTheme.typography.headlineLarge, color = colors.textPrimary, textAlign = TextAlign.Center)
        Spacer(Modifier.height(8.dp))
        Text(
            "Personalising predictions, reminders and Aria's guidance for your cycle.",
            style = MaterialTheme.typography.bodyLarge,
            color = colors.textSecondary,
            textAlign = TextAlign.Center
        )
        Spacer(Modifier.height(28.dp))
        CircularProgressIndicator(color = BrandViolet)
    }
}

@Composable
fun NotificationPermissionScreen(nav: NavController) {
    val colors = LocalFemCuraColors.current
    ScreenBody {
        Spacer(Modifier.height(32.dp))
        Box(
            Modifier.size(84.dp).clip(CircleShape).background(BrandGradient)
                .align(Alignment.CenterHorizontally),
            contentAlignment = Alignment.Center
        ) {
            Icon(Icons.Filled.Notifications, contentDescription = null, tint = Color.White, modifier = Modifier.size(40.dp))
        }
        Spacer(Modifier.height(16.dp))
        Text(
            "Never miss an important day",
            style = MaterialTheme.typography.headlineLarge,
            color = colors.textPrimary,
            textAlign = TextAlign.Center,
            modifier = Modifier.fillMaxWidth()
        )
        Text(
            "Get gentle reminders for your period, fertile days, pill and water — only what you choose.",
            style = MaterialTheme.typography.bodyLarge,
            color = colors.textSecondary,
            textAlign = TextAlign.Center
        )
        Spacer(Modifier.height(20.dp))
        GradientButton("Allow notifications", trailingIcon = Icons.Filled.Notifications, onClick = { nav.navigate(Routes.PAYWALL) })
        SecondaryButton("Maybe later", onClick = { nav.navigate(Routes.PAYWALL) })
    }
}

@Composable
fun PaywallScreen(nav: NavController) {
    val colors = LocalFemCuraColors.current
    var selected by remember { mutableIntStateOf(0) }
    ScreenBody {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
            Box(
                Modifier.size(38.dp).clip(CircleShape).background(colors.surface)
                    .clickable { nav.navigate(Routes.EXIT_SURVEY) },
                contentAlignment = Alignment.Center
            ) {
                Icon(Icons.Filled.Close, contentDescription = "Close", tint = colors.textSecondary, modifier = Modifier.size(20.dp))
            }
        }
        AppLogo(size = 64.dp)
        Text("FemCura+", style = MaterialTheme.typography.headlineLarge, color = colors.textPrimary)
        Text(
            "Unlimited Aria chat, advanced predictions and full nutrition plans.",
            style = MaterialTheme.typography.bodyLarge,
            color = colors.textSecondary
        )
        // Visual benefit rows (board: offer panels are visual, not text-heavy)
        listOf(
            "Unlimited Aria AI chat & voice",
            "Advanced cycle & fertility predictions",
            "AI nutrition plans for every phase",
            "Pregnancy tracker with kick counter"
        ).forEach { benefit ->
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    Modifier.size(26.dp).clip(CircleShape).background(BrandGradient),
                    contentAlignment = Alignment.Center
                ) {
                    Icon(Icons.Filled.Check, contentDescription = null, tint = Color.White, modifier = Modifier.size(15.dp))
                }
                Spacer(Modifier.size(12.dp))
                Text(benefit, style = MaterialTheme.typography.bodyLarge, color = colors.textPrimary, maxLines = 2, overflow = TextOverflow.Ellipsis)
            }
        }
        Spacer(Modifier.height(8.dp))
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            PaywallPlanCard(
                title = "Yearly",
                priceLine = "Rs458.33/mo",
                subLine = "Rs5,500/year · 3 days free",
                badge = "BEST VALUE",
                selected = selected == 0,
                onClick = { selected = 0 },
                modifier = Modifier.weight(1f)
            )
            PaywallPlanCard(
                title = "Monthly",
                priceLine = "Rs1,400/mo",
                subLine = "Billed monthly",
                badge = null,
                selected = selected == 1,
                onClick = { selected = 1 },
                modifier = Modifier.weight(1f)
            )
        }
        PaywallPlanCard(
            title = "6 Months",
            priceLine = "1 week free",
            subLine = "Then Rs5,500 / 6 months",
            badge = null,
            selected = selected == 2,
            onClick = { selected = 2 },
            modifier = Modifier.fillMaxWidth()
        )
        GradientButton("Start free trial", onClick = { nav.navigate(Routes.WELLNESS_PAYWALL) })
        Text(
            "Cancel anytime. Restore purchases",
            style = MaterialTheme.typography.bodySmall,
            color = BrandViolet,
            textAlign = TextAlign.Center,
            modifier = Modifier.fillMaxWidth().clickable { nav.navigate(Routes.RESTORE_PURCHASES) }
        )
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.Center) {
            Text("Privacy Policy", style = MaterialTheme.typography.bodySmall, color = colors.textSecondary,
                modifier = Modifier.clickable { nav.navigate(Routes.PRIVACY) }.padding(6.dp))
            Text("Terms of Use", style = MaterialTheme.typography.bodySmall, color = colors.textSecondary,
                modifier = Modifier.clickable { nav.navigate(Routes.TERMS) }.padding(6.dp))
        }
    }
}

@Composable
fun WellnessPaywallScreen(nav: NavController) {
    val colors = LocalFemCuraColors.current
    var selected by remember { mutableIntStateOf(0) }
    ScreenBody {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
            Box(
                Modifier.size(38.dp).clip(CircleShape).background(colors.surface)
                    .clickable { nav.navigate(Routes.HOME) { popUpTo(Routes.WELCOME) { inclusive = true } } },
                contentAlignment = Alignment.Center
            ) {
                Icon(Icons.Filled.Close, contentDescription = "Close", tint = colors.textSecondary, modifier = Modifier.size(20.dp))
            }
        }
        FemCuraImage(imageRes = R.drawable.img_paywall_wellness, height = 200.dp, contentDescription = "Wellness")
        Text("Wellness Plans", style = MaterialTheme.typography.headlineLarge, color = colors.textPrimary)
        Text(
            "Guided programs for hormones, sleep, skin and stress — matched to your cycle phase.",
            style = MaterialTheme.typography.bodyLarge,
            color = colors.textSecondary
        )
        FemCuraImage(imageRes = R.drawable.img_wellness_plan, height = 150.dp, contentDescription = "Wellness programs")
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            PaywallPlanCard(
                title = "Yearly", priceLine = "Rs458.33/mo",
                subLine = "Rs5,500/year · 3 days free", badge = "POPULAR",
                selected = selected == 0, onClick = { selected = 0 },
                modifier = Modifier.weight(1f)
            )
            PaywallPlanCard(
                title = "Monthly", priceLine = "Rs1,400/mo",
                subLine = "Billed monthly", badge = null,
                selected = selected == 1, onClick = { selected = 1 },
                modifier = Modifier.weight(1f)
            )
        }
        GradientButton("Continue", onClick = {
            nav.navigate(Routes.HOME) { popUpTo(Routes.WELCOME) { inclusive = true } }
        })
        SecondaryButton("Continue for free", onClick = {
            nav.navigate(Routes.HOME) { popUpTo(Routes.WELCOME) { inclusive = true } }
        })
    }
}

@Composable
fun ExitSurveyScreen(nav: NavController) {
    var selected by remember { mutableIntStateOf(-1) }
    val reasons = listOf(
        "Too expensive", "Just exploring", "I use another app",
        "Not sure it is for me", "Other"
    )
    OnboardingScaffold(
        step = 5,
        title = "Before you go",
        subtitle = "Tell us why, so we can improve FemCura.",
        buttonText = "Submit",
        onNext = { nav.navigate(Routes.HOME) { popUpTo(Routes.WELCOME) { inclusive = true } } }
    ) {
        reasons.forEachIndexed { i, r ->
            OptionRow(r, selected = selected == i, onClick = { selected = i })
        }
    }
}
