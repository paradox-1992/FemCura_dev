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
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AccountCircle
import androidx.compose.material.icons.filled.Assessment
import androidx.compose.material.icons.filled.Backup
import androidx.compose.material.icons.filled.Bedtime
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material.icons.filled.DarkMode
import androidx.compose.material.icons.filled.Diamond
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.HealthAndSafety
import androidx.compose.material.icons.filled.Language
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.PregnantWoman
import androidx.compose.material.icons.filled.Restaurant
import androidx.compose.material.icons.filled.Restore
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Star
import androidx.compose.material.icons.filled.SwapHoriz
import androidx.compose.material.icons.filled.WaterDrop
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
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
import com.femcura.app.data.DummyData
import com.femcura.app.R
import com.femcura.app.navigation.Routes
import com.femcura.app.ui.components.AppLogo
import com.femcura.app.ui.components.FemCuraCard
import com.femcura.app.ui.components.GradientButton
import com.femcura.app.ui.components.OptionRow
import com.femcura.app.ui.components.ScreenBody
import com.femcura.app.ui.components.ScreenHeader
import com.femcura.app.ui.components.SecondaryButton
import com.femcura.app.ui.components.SettingsRow
import com.femcura.app.ui.components.ToggleRow
import com.femcura.app.ui.theme.BrandGradient
import com.femcura.app.ui.theme.BrandViolet
import com.femcura.app.ui.theme.LocalFemCuraColors
import com.femcura.app.ui.theme.ThemeMode

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SettingsScreen(
    nav: NavController,
    themeMode: ThemeMode,
    onThemeModeChange: (ThemeMode) -> Unit
) {
    val colors = LocalFemCuraColors.current
    var sheet by remember { mutableStateOf<String?>(null) }
    ScreenBody {
        ScreenHeader("Settings", onBack = { nav.popBackStack() })
        // Profile card
        FemCuraCard(onClick = { nav.navigate(Routes.EDIT_PROFILE) }) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                androidx.compose.foundation.Image(
                    painter = androidx.compose.ui.res.painterResource(R.drawable.img_profile_avatar),
                    contentDescription = "Profile photo",
                    contentScale = androidx.compose.ui.layout.ContentScale.Crop,
                    modifier = Modifier.size(56.dp).clip(CircleShape)
                )
                Spacer(Modifier.width(14.dp))
                Column(Modifier.weight(1f)) {
                    Text(DummyData.PROFILE_NAME, style = MaterialTheme.typography.titleLarge, color = colors.textPrimary, maxLines = 2, overflow = TextOverflow.Ellipsis)
                    Text("ayesha@example.com", style = MaterialTheme.typography.bodySmall, color = colors.textSecondary, maxLines = 1)
                }
            }
        }
        // Upgrade banner
        Box(
            Modifier.fillMaxWidth().clip(RoundedCornerShape(22.dp)).background(BrandGradient)
                .clickable { nav.navigate(Routes.PAYWALL) }.padding(18.dp)
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Filled.Diamond, contentDescription = null, tint = Color.White, modifier = Modifier.size(28.dp))
                Spacer(Modifier.width(12.dp))
                Column(Modifier.weight(1f)) {
                    Text("Upgrade to FemCura+", style = MaterialTheme.typography.titleMedium, color = Color.White, maxLines = 2, overflow = TextOverflow.Ellipsis)
                    Text("Unlimited Aria, advanced predictions", style = MaterialTheme.typography.bodySmall, color = Color.White.copy(alpha = 0.9f), maxLines = 2, overflow = TextOverflow.Ellipsis)
                }
            }
        }
        FemCuraCard {
            Column {
                SettingsRow(Icons.Filled.Backup, "Backup & Restore", "Login or Signup to sync", onClick = { nav.navigate(Routes.LOGIN) })
                SettingsRow(Icons.Filled.Restore, "Restore Purchases", null, onClick = { nav.navigate(Routes.RESTORE_PURCHASES) })
                SettingsRow(Icons.Filled.HealthAndSafety, "Health Connect", "Sync steps, sleep & weight", onClick = { nav.navigate(Routes.HEALTH_CONNECT) })
                SettingsRow(Icons.Filled.Assessment, "My Reports", "Cycle & symptom reports", onClick = { nav.navigate(Routes.MY_REPORTS) })
            }
        }
        Text("My Goal", style = MaterialTheme.typography.titleLarge, color = colors.textPrimary)
        FemCuraCard {
            Column {
                SettingsRow(Icons.Filled.WaterDrop, "Track Periods", "Selected", onClick = { })
                SettingsRow(Icons.Filled.Favorite, "Get Pregnant", "Fertile window & chances", onClick = { sheet = "get_pregnant" })
                SettingsRow(Icons.Filled.PregnantWoman, "Track Pregnancy", "Week-by-week care", onClick = { sheet = "pregnancy" })
            }
        }
        FemCuraCard {
            Column {
                SettingsRow(Icons.Filled.CalendarMonth, "Periods Settings", null, onClick = { nav.navigate(Routes.PERIODS_SETTINGS) })
                SettingsRow(Icons.Filled.Settings, "General Setting", null, onClick = { nav.navigate(Routes.GENERAL_SETTING) })
                SettingsRow(Icons.Filled.Restaurant, "Nutrition Setting", null, onClick = { nav.navigate(Routes.NUTRITION_SETTING) })
                SettingsRow(
                    Icons.Filled.DarkMode, "App Theme",
                    when (themeMode) {
                        ThemeMode.LIGHT -> "Light"
                        ThemeMode.DARK -> "Dark"
                        ThemeMode.SYSTEM -> "System Default"
                    },
                    onClick = { nav.navigate(Routes.APP_THEME) }
                )
                SettingsRow(Icons.Filled.Notifications, "Reminders", null, onClick = { nav.navigate(Routes.REMINDERS) })
                SettingsRow(Icons.Filled.Star, "Rate Us", null, onClick = { nav.navigate(Routes.RATE_US) })
            }
        }
    }

    if (sheet != null) {
        ModalBottomSheet(
            onDismissRequest = { sheet = null },
            sheetState = rememberModalBottomSheetState()
        ) {
            Column(Modifier.padding(horizontal = 20.dp, vertical = 12.dp)) {
                if (sheet == "get_pregnant") {
                    Text("Get Pregnant Mode", style = MaterialTheme.typography.headlineSmall, color = colors.textPrimary)
                    Spacer(Modifier.height(8.dp))
                    Text(
                        "See your fertile window and daily pregnancy chance, with test reminders.",
                        style = MaterialTheme.typography.bodyMedium, color = colors.textSecondary
                    )
                } else {
                    Text("Discover Pregnancy Mode", style = MaterialTheme.typography.headlineSmall, color = colors.textPrimary)
                    Spacer(Modifier.height(8.dp))
                    Text(
                        "Week-by-week baby growth, kick counter and trimester guides.",
                        style = MaterialTheme.typography.bodyMedium, color = colors.textSecondary
                    )
                }
                Spacer(Modifier.height(16.dp))
                GradientButton(
                    "Switch Mode",
                    trailingIcon = Icons.Filled.SwapHoriz,
                    onClick = {
                        val target = if (sheet == "pregnancy") Routes.PREGNANCY_HOME else Routes.PERIODS
                        sheet = null
                        nav.navigate(target)
                    }
                )
                Spacer(Modifier.height(10.dp))
                SecondaryButton("Not now", onClick = { sheet = null })
                Spacer(Modifier.height(20.dp))
            }
        }
    }
}

@Composable
fun EditProfileScreen(nav: NavController) {
    var name by remember { mutableStateOf(DummyData.PROFILE_NAME) }
    var email by remember { mutableStateOf("ayesha@example.com") }
    ScreenBody {
        ScreenHeader("Edit Profile", onBack = { nav.popBackStack() })
        Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) {
            androidx.compose.foundation.Image(
                painter = androidx.compose.ui.res.painterResource(R.drawable.img_profile_avatar),
                contentDescription = "Profile photo",
                contentScale = androidx.compose.ui.layout.ContentScale.Crop,
                modifier = Modifier.size(92.dp).clip(CircleShape)
            )
        }
        OutlinedTextField(name, { name = it }, label = { Text("Name") }, modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(16.dp), singleLine = true)
        OutlinedTextField(email, { email = it }, label = { Text("Email") }, modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(16.dp), singleLine = true)
        GradientButton("Save", trailingIcon = null, onClick = { nav.popBackStack() })
    }
}

@Composable
fun RestorePurchasesScreen(nav: NavController) {
    val colors = LocalFemCuraColors.current
    ScreenBody {
        ScreenHeader("Restore Purchases", onBack = { nav.popBackStack() })
        FemCuraCard {
            Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.fillMaxWidth()) {
                AppLogo(size = 64.dp)
                Spacer(Modifier.height(12.dp))
                Text("FemCura+", style = MaterialTheme.typography.titleLarge, color = colors.textPrimary)
                Text(
                    "Already subscribed on another device? Restore your purchase here.",
                    style = MaterialTheme.typography.bodyMedium, color = colors.textSecondary,
                    textAlign = TextAlign.Center
                )
            }
        }
        GradientButton("Restore", onClick = { nav.popBackStack() })
        SecondaryButton("Upgrade to FemCura+", onClick = { nav.navigate(Routes.PAYWALL) })
    }
}

@Composable
fun MyReportsScreen(nav: NavController) {
    val colors = LocalFemCuraColors.current
    ScreenBody {
        ScreenHeader("My Reports", onBack = { nav.popBackStack() })
        listOf(
            "Cycle report" to "Last 6 cycles · average 28 days",
            "Symptom report" to "Most logged: fatigue, cramps",
            "Nutrition report" to "Average 1,580 kcal / day"
        ).forEach { (t, s) ->
            FemCuraCard(onClick = { nav.navigate(Routes.CYCLE_ANALYSIS) }) {
                Column {
                    Text(t, style = MaterialTheme.typography.titleMedium, color = colors.textPrimary, maxLines = 2, overflow = TextOverflow.Ellipsis)
                    Text(s, style = MaterialTheme.typography.bodySmall, color = colors.textSecondary, maxLines = 2, overflow = TextOverflow.Ellipsis)
                }
            }
        }
    }
}

@Composable
fun PeriodsSettingsScreen(nav: NavController) {
    var prediction by remember { mutableStateOf(true) }
    var fertile by remember { mutableStateOf(true) }
    ScreenBody {
        ScreenHeader("Periods Settings", onBack = { nav.popBackStack() })
        FemCuraCard {
            Column {
                SettingsRow(Icons.Filled.CalendarMonth, "Last period start", DummyData.LAST_PERIOD, onClick = { nav.navigate(Routes.EDIT_PERIOD_DATES) })
                SettingsRow(Icons.Filled.WaterDrop, "Period length", "5 days", onClick = { nav.navigate(Routes.PERIOD_LENGTH) })
                SettingsRow(Icons.Filled.CalendarMonth, "Cycle length", "${DummyData.CYCLE_LENGTH} days", onClick = { nav.navigate(Routes.CYCLE_LENGTH) })
                ToggleRow(Icons.Filled.Notifications, "Period predictions", "Show predicted days", prediction) { prediction = it }
                ToggleRow(Icons.Filled.Favorite, "Fertile window", "Show fertile days", fertile) { fertile = it }
            }
        }
    }
}

@Composable
fun GeneralSettingScreen(nav: NavController) {
    ScreenBody {
        ScreenHeader("General Setting", onBack = { nav.popBackStack() })
        FemCuraCard {
            Column {
                SettingsRow(Icons.Filled.Language, "Language", "English", onClick = { nav.navigate(Routes.LANGUAGE) })
                SettingsRow(Icons.Filled.Lock, "Privacy Policy", null, onClick = { nav.navigate(Routes.PRIVACY) })
                SettingsRow(Icons.Filled.Assessment, "Terms of Use", null, onClick = { nav.navigate(Routes.TERMS) })
                SettingsRow(Icons.Filled.Backup, "Data & Backup", null, onClick = { nav.navigate(Routes.LOGIN) })
                SettingsRow(Icons.Filled.Person, "About FemCura", "Version 1.0", onClick = { nav.navigate(Routes.ABOUT) })
            }
        }
    }
}

@Composable
fun NutritionSettingScreen(nav: NavController) {
    ScreenBody {
        ScreenHeader("Nutrition Setting", onBack = { nav.popBackStack() })
        FemCuraCard {
            Column {
                SettingsRow(Icons.Filled.Restaurant, "Goal", "Eat for my cycle", onClick = { nav.navigate(Routes.NUTRITION_ONBOARDING) })
                SettingsRow(Icons.Filled.Restaurant, "Diet", "No restrictions", onClick = { nav.navigate(Routes.NUTRITION_ONBOARDING) })
                SettingsRow(Icons.Filled.Favorite, "Allergies", "None", onClick = { nav.navigate(Routes.NUTRITION_ONBOARDING) })
                SettingsRow(Icons.Filled.Assessment, "Calorie target", "${DummyData.CALORIE_TARGET} kcal", onClick = { nav.navigate(Routes.MACROS) })
            }
        }
    }
}

@Composable
fun AppThemeScreen(
    nav: NavController,
    themeMode: ThemeMode,
    onThemeModeChange: (ThemeMode) -> Unit
) {
    ScreenBody {
        ScreenHeader("App Theme", onBack = { nav.popBackStack() })
        OptionRow("Light", "Default white theme", selected = themeMode == ThemeMode.LIGHT, onClick = { onThemeModeChange(ThemeMode.LIGHT) })
        OptionRow("Dark", "Deep plum-navy theme", selected = themeMode == ThemeMode.DARK, onClick = { onThemeModeChange(ThemeMode.DARK) })
        OptionRow("System Default", "Follow device setting", selected = themeMode == ThemeMode.SYSTEM, onClick = { onThemeModeChange(ThemeMode.SYSTEM) })
    }
}

@Composable
fun RemindersScreen(nav: NavController) {
    var period by remember { mutableStateOf(true) }
    var fertile by remember { mutableStateOf(true) }
    var pill by remember { mutableStateOf(false) }
    var water by remember { mutableStateOf(true) }
    ScreenBody {
        ScreenHeader("Reminders", onBack = { nav.popBackStack() })
        FemCuraCard {
            Column {
                ToggleRow(Icons.Filled.WaterDrop, "Period reminder", "2 days before · 9:00 AM", period) { period = it }
                ToggleRow(Icons.Filled.Favorite, "Fertile days", "Start of fertile window", fertile) { fertile = it }
                ToggleRow(Icons.Filled.Bedtime, "Pill reminder", "Daily · 9:00 PM", pill) { pill = it }
                ToggleRow(Icons.Filled.WaterDrop, "Water reminder", "Every 2 hours", water) { water = it }
            }
        }
    }
}

@Composable
fun RateUsScreen(nav: NavController) {
    val colors = LocalFemCuraColors.current
    var rating by remember { mutableIntStateOf(5) }
    ScreenBody {
        ScreenHeader("Rate Us", onBack = { nav.popBackStack() })
        Spacer(Modifier.height(16.dp))
        Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) { AppLogo(size = 76.dp) }
        Text(
            "Enjoying FemCura?",
            style = MaterialTheme.typography.headlineLarge,
            color = colors.textPrimary,
            textAlign = TextAlign.Center,
            modifier = Modifier.fillMaxWidth()
        )
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.Center) {
            (1..5).forEach { i ->
                Icon(
                    Icons.Filled.Star,
                    contentDescription = "$i stars",
                    tint = if (i <= rating) Color(0xFFF2A93B) else colors.border,
                    modifier = Modifier.size(42.dp).clickable { rating = i }.padding(4.dp)
                )
            }
        }
        GradientButton("Submit", trailingIcon = null, onClick = { nav.popBackStack() })
        SecondaryButton("Maybe later", onClick = { nav.popBackStack() })
    }
}
