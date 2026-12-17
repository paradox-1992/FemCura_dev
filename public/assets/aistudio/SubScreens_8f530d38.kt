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
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.BarChart
import androidx.compose.material.icons.filled.CameraAlt
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.HealthAndSafety
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.QrCodeScanner
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.WaterDrop
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Slider
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.navigation.NavController
import com.femcura.app.data.DummyData
import com.femcura.app.R
import com.femcura.app.navigation.Routes
import com.femcura.app.ui.components.AppLogo
import com.femcura.app.ui.components.ArticleCard
import com.femcura.app.ui.components.FemCuraCard
import com.femcura.app.ui.components.GradientButton
import com.femcura.app.ui.components.MacroBar
import com.femcura.app.ui.components.OptionRow
import com.femcura.app.ui.components.FemCuraImage
import com.femcura.app.ui.components.ProgressRing
import com.femcura.app.ui.components.ScreenBody
import com.femcura.app.ui.components.ScreenHeader
import com.femcura.app.ui.components.SecondaryButton
import com.femcura.app.ui.components.SectionHeader
import com.femcura.app.ui.components.SettingsRow
import com.femcura.app.ui.components.StatCard
import com.femcura.app.ui.components.SymptomChip
import com.femcura.app.ui.components.ToggleRow
import com.femcura.app.ui.theme.BrandGradient
import com.femcura.app.ui.theme.BrandViolet
import com.femcura.app.ui.theme.LocalFemCuraColors
import com.femcura.app.ui.theme.PhaseFertile
import com.femcura.app.ui.theme.PhaseFollicular
import com.femcura.app.ui.theme.PhaseLuteal
import com.femcura.app.ui.theme.PhasePeriod

@Composable
fun LogSymptomsScreen(nav: NavController) {
    val colors = LocalFemCuraColors.current
    var flow by remember { mutableIntStateOf(0) }
    var mood by remember { mutableIntStateOf(1) }
    var sleep by remember { mutableFloatStateOf(7f) }
    var energy by remember { mutableFloatStateOf(3f) }
    var water by remember { mutableIntStateOf(4) }
    val selectedSymptoms = remember { mutableStateOf(setOf("Fatigue")) }
    ScreenBody {
        ScreenHeader("Log Symptoms", onBack = { nav.popBackStack() })
        Text("Flow", style = MaterialTheme.typography.titleLarge, color = colors.textPrimary)
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            DummyData.flows.forEachIndexed { i, f ->
                SymptomChip(f, selected = flow == i, onClick = { flow = i }, modifier = Modifier.weight(1f))
            }
        }
        SectionHeader("Symptoms")
        DummyData.symptoms.chunked(3).forEach { row ->
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                row.forEach { s ->
                    SymptomChip(
                        s,
                        selected = s in selectedSymptoms.value,
                        onClick = {
                            selectedSymptoms.value =
                                if (s in selectedSymptoms.value) selectedSymptoms.value - s
                                else selectedSymptoms.value + s
                        },
                        modifier = Modifier.weight(1f)
                    )
                }
                repeat(3 - row.size) { Spacer(Modifier.weight(1f)) }
            }
        }
        SectionHeader("Mood")
        DummyData.moods.chunked(4).forEach { row ->
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                row.forEachIndexed { i, m ->
                    SymptomChip(m, selected = mood == i, onClick = { mood = i }, modifier = Modifier.weight(1f))
                }
            }
        }
        FemCuraCard {
            Column {
                Text("Sleep · ${sleep.toInt()} hours", style = MaterialTheme.typography.titleMedium, color = colors.textPrimary)
                Slider(value = sleep, onValueChange = { sleep = it }, valueRange = 0f..12f)
                Text("Energy · ${energy.toInt()} / 5", style = MaterialTheme.typography.titleMedium, color = colors.textPrimary)
                Slider(value = energy, onValueChange = { energy = it }, valueRange = 1f..5f, steps = 3)
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("Water · $water glasses", style = MaterialTheme.typography.titleMedium, color = colors.textPrimary, modifier = Modifier.weight(1f))
                    Box(
                        Modifier.size(38.dp).clip(CircleShape).background(BrandGradient)
                            .clickable { water++ },
                        contentAlignment = Alignment.Center
                    ) {
                        Icon(Icons.Filled.Add, contentDescription = "Add water", tint = Color.White, modifier = Modifier.size(20.dp))
                    }
                }
            }
        }
        OutlinedTextField(
            value = "", onValueChange = { },
            placeholder = { Text("Notes (optional)") },
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(16.dp),
            minLines = 2
        )
        GradientButton("Save", trailingIcon = Icons.Filled.Check, onClick = { nav.popBackStack() })
    }
}

@Composable
fun ArticleDetailScreen(nav: NavController) {
    val colors = LocalFemCuraColors.current
    val article = DummyData.articles.first()
    ScreenBody {
        ScreenHeader(article.category, onBack = { nav.popBackStack() })
        FemCuraImage(imageRes = article.imageRes, height = 210.dp, contentDescription = article.category)
        Text(article.title, style = MaterialTheme.typography.headlineLarge, color = colors.textPrimary, maxLines = 2, overflow = TextOverflow.Ellipsis)
        Text("${article.category} · ${article.readTime}", style = MaterialTheme.typography.bodySmall, color = colors.textSecondary)
        Text(
            "In the luteal phase, progesterone rises and serotonin can dip, which is why cravings and tiredness are so common. This is your body preparing for a possible pregnancy — and asking for more fuel and rest.",
            style = MaterialTheme.typography.bodyLarge, color = colors.textPrimary
        )
        Text(
            "Try pairing complex carbs with protein, keep magnesium-rich foods like nuts and leafy greens nearby, and plan gentler movement. Small, steady choices make this week far easier.",
            style = MaterialTheme.typography.bodyLarge, color = colors.textPrimary
        )
        SectionHeader("Related articles")
        LazyRow(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            items(DummyData.articles.drop(1).take(4)) { a ->
                ArticleCard(a.title, a.category, a.readTime, onClick = { nav.navigate(Routes.ARTICLE_DETAIL) }, imageRes = a.imageRes)
            }
        }
    }
}

@Composable
fun CategoryScreen(nav: NavController) {
    val colors = LocalFemCuraColors.current
    ScreenBody {
        ScreenHeader("Periods", onBack = { nav.popBackStack() })
        DummyData.articles.forEach { a ->
            FemCuraCard(onClick = { nav.navigate(Routes.ARTICLE_DETAIL) }, contentPadding = androidx.compose.foundation.layout.PaddingValues(12.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.width(92.dp)) { FemCuraImage(imageRes = a.imageRes, height = 72.dp, contentDescription = a.category) }
                    Spacer(Modifier.width(14.dp))
                    Column(Modifier.weight(1f)) {
                        Text(a.title, style = MaterialTheme.typography.titleSmall, color = colors.textPrimary, maxLines = 2, overflow = TextOverflow.Ellipsis)
                        Spacer(Modifier.height(4.dp))
                        Text("${a.category} · ${a.readTime}", style = MaterialTheme.typography.labelSmall, color = colors.textSecondary, maxLines = 1)
                    }
                }
            }
        }
    }
}

@Composable
fun SearchScreen(nav: NavController) {
    val colors = LocalFemCuraColors.current
    var query by remember { mutableStateOf("") }
    ScreenBody {
        ScreenHeader("Search", onBack = { nav.popBackStack() })
        OutlinedTextField(
            value = query, onValueChange = { query = it },
            placeholder = { Text("Search articles, symptoms, foods") },
            leadingIcon = { Icon(Icons.Filled.Search, contentDescription = null) },
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(24.dp),
            singleLine = true
        )
        SectionHeader("Popular topics")
        listOf("Luteal phase", "Fertile window", "Iron foods", "Sleep", "Pregnancy week 12", "PCOS")
            .chunked(3).forEach { row ->
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    row.forEach { t ->
                        SymptomChip(t, selected = false, onClick = { query = t }, modifier = Modifier.weight(1f))
                    }
                }
            }
        SectionHeader("Results")
        DummyData.articles
            .filter { query.isBlank() || it.title.contains(query, true) || it.category.contains(query, true) }
            .forEach { a ->
                FemCuraCard(onClick = { nav.navigate(Routes.ARTICLE_DETAIL) }) {
                    Column {
                        Text(a.title, style = MaterialTheme.typography.titleMedium, color = colors.textPrimary, maxLines = 2, overflow = TextOverflow.Ellipsis)
                        Text("${a.category} · ${a.readTime}", style = MaterialTheme.typography.bodySmall, color = colors.textSecondary)
                    }
                }
            }
    }
}

@Composable
fun LoginScreen(nav: NavController) {
    val colors = LocalFemCuraColors.current
    var isSignup by remember { mutableStateOf(false) }
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    ScreenBody {
        ScreenHeader(if (isSignup) "Create account" else "Welcome back", onBack = { nav.popBackStack() })
        Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) { AppLogo(size = 76.dp) }
        Text(
            if (isSignup) "Sign up to back up your FemCura data." else "Log in to restore your FemCura data.",
            style = MaterialTheme.typography.bodyLarge, color = colors.textSecondary,
            textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth()
        )
        OutlinedTextField(email, { email = it }, label = { Text("Email") }, modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(16.dp), singleLine = true)
        OutlinedTextField(
            password, { password = it }, label = { Text("Password") },
            visualTransformation = PasswordVisualTransformation(),
            modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(16.dp), singleLine = true
        )
        GradientButton(if (isSignup) "Sign up" else "Log in", onClick = {
            nav.navigate(Routes.HOME) { popUpTo(Routes.WELCOME) { inclusive = true } }
        })
        SecondaryButton("Continue with Google", onClick = {
            nav.navigate(Routes.HOME) { popUpTo(Routes.WELCOME) { inclusive = true } }
        })
        Text(
            if (isSignup) "Already have an account? Log in" else "New to FemCura? Sign up",
            style = MaterialTheme.typography.bodyMedium, color = BrandViolet,
            textAlign = TextAlign.Center,
            modifier = Modifier.fillMaxWidth().clickable { isSignup = !isSignup }.padding(8.dp)
        )
    }
}

@Composable
fun NotificationsScreen(nav: NavController) {
    val colors = LocalFemCuraColors.current
    ScreenBody {
        ScreenHeader("Notifications", onBack = { nav.popBackStack() })
        listOf(
            "Period in 6 days" to "Your period is predicted to start on 22 Dec.",
            "Luteal phase tip" to "Magnesium-rich dinner ideas for tonight.",
            "Water reminder" to "Time for a glass of water."
        ).forEach { (t, s) ->
            FemCuraCard {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(
                        Modifier.size(44.dp).clip(CircleShape).background(BrandGradient),
                        contentAlignment = Alignment.Center
                    ) {
                        Icon(Icons.Filled.Notifications, contentDescription = null, tint = Color.White, modifier = Modifier.size(22.dp))
                    }
                    Spacer(Modifier.width(14.dp))
                    Column(Modifier.weight(1f)) {
                        Text(t, style = MaterialTheme.typography.titleMedium, color = colors.textPrimary, maxLines = 2, overflow = TextOverflow.Ellipsis)
                        Text(s, style = MaterialTheme.typography.bodySmall, color = colors.textSecondary, maxLines = 2, overflow = TextOverflow.Ellipsis)
                    }
                }
            }
        }
        SecondaryButton("Reminder settings", onClick = { nav.navigate(Routes.REMINDERS) })
    }
}

@Composable
fun TipDetailScreen(nav: NavController) {
    val colors = LocalFemCuraColors.current
    ScreenBody {
        ScreenHeader("Tip of the day", onBack = { nav.popBackStack() })
        FemCuraImage(imageRes = R.drawable.img_daily_tip, height = 210.dp, contentDescription = "Daily tip")
        SymptomChip(DummyData.PHASE_LABEL, selected = true, onClick = { })
        Text(
            "Gentle movement eases luteal-phase fatigue",
            style = MaterialTheme.typography.headlineLarge, color = colors.textPrimary,
            maxLines = 2, overflow = TextOverflow.Ellipsis
        )
        Text(
            "A 20-minute walk, light stretching or yoga today can lift your mood, ease bloating and help you sleep tonight. Listen to your body — gentle counts.",
            style = MaterialTheme.typography.bodyLarge, color = colors.textPrimary
        )
        GradientButton("Ask Aria about this", onClick = { nav.navigate(Routes.CHAT) })
    }
}

@Composable
fun CycleAnalysisScreen(nav: NavController) {
    val colors = LocalFemCuraColors.current
    ScreenBody {
        ScreenHeader("Cycle Analysis", onBack = { nav.popBackStack() })
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            StatCard("Average cycle", "28 days", Modifier.weight(1f))
            StatCard("Average period", "5 days", Modifier.weight(1f))
        }
        FemCuraCard {
            Column {
                Text("Cycle history", style = MaterialTheme.typography.titleMedium, color = colors.textPrimary)
                Spacer(Modifier.height(14.dp))
                listOf("Nov" to 28, "Oct" to 27, "Sep" to 29, "Aug" to 28, "Jul" to 28).forEach { (m, d) ->
                    MacroBar(m, "$d days", d / 35f, PhaseLuteal)
                    Spacer(Modifier.height(12.dp))
                }
            }
        }
        FemCuraCard {
            Column {
                Text("Phase breakdown", style = MaterialTheme.typography.titleMedium, color = colors.textPrimary)
                Spacer(Modifier.height(12.dp))
                MacroBar("Period", "5 days", 5f / 28f, PhasePeriod)
                Spacer(Modifier.height(12.dp))
                MacroBar("Follicular", "7 days", 7f / 28f, PhaseFollicular)
                Spacer(Modifier.height(12.dp))
                MacroBar("Fertile", "6 days", 6f / 28f, PhaseFertile)
                Spacer(Modifier.height(12.dp))
                MacroBar("Luteal", "10 days", 10f / 28f, PhaseLuteal)
            }
        }
        FemCuraCard {
            Text(
                "Your cycles look regular. Keep logging symptoms so predictions stay accurate.",
                style = MaterialTheme.typography.bodyMedium, color = colors.textSecondary
            )
        }
    }
}

@Composable
fun LogPreviousCycleScreen(nav: NavController) {
    val colors = LocalFemCuraColors.current
    var start by remember { mutableIntStateOf(24) }
    ScreenBody {
        ScreenHeader("Log Previous Cycle", onBack = { nav.popBackStack() })
        Text("When did that period start?", style = MaterialTheme.typography.bodyLarge, color = colors.textSecondary)
        FemCuraCard {
            Column {
                Text("November 2026", style = MaterialTheme.typography.titleMedium, color = colors.textPrimary)
                Spacer(Modifier.height(12.dp))
                (1..30).chunked(7).forEach { week ->
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        week.forEach { day ->
                            val inRange = day in start..(start + 4)
                            Box(
                                Modifier.size(40.dp).clip(CircleShape)
                                    .background(
                                        if (inRange) androidx.compose.ui.graphics.Brush.linearGradient(listOf(PhasePeriod, PhasePeriod))
                                        else androidx.compose.ui.graphics.Brush.linearGradient(listOf(Color.Transparent, Color.Transparent))
                                    )
                                    .clickable { start = day },
                                contentAlignment = Alignment.Center
                            ) {
                                Text(
                                    day.toString(),
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = if (inRange) Color.White else colors.textPrimary,
                                    fontWeight = if (inRange) FontWeight.Bold else FontWeight.Normal
                                )
                            }
                        }
                        repeat(7 - week.size) { Spacer(Modifier.size(40.dp)) }
                    }
                    Spacer(Modifier.height(6.dp))
                }
            }
        }
        GradientButton("Save", trailingIcon = Icons.Filled.Check, onClick = { nav.popBackStack() })
    }
}

@Composable
fun ChatHistoryScreen(nav: NavController) {
    val colors = LocalFemCuraColors.current
    ScreenBody {
        ScreenHeader("Chat History", onBack = { nav.popBackStack() })
        listOf(
            "Luteal phase tiredness" to "Today · Aria",
            "Iron-rich dinner ideas" to "Yesterday · Aria",
            "Is my cycle normal?" to "12 Dec · Aria"
        ).forEach { (t, s) ->
            FemCuraCard(onClick = { nav.navigate(Routes.CHAT) }) {
                Column {
                    Text(t, style = MaterialTheme.typography.titleMedium, color = colors.textPrimary, maxLines = 2, overflow = TextOverflow.Ellipsis)
                    Text(s, style = MaterialTheme.typography.bodySmall, color = colors.textSecondary)
                }
            }
        }
    }
}

@Composable
fun AddFoodScreen(nav: NavController) {
    val colors = LocalFemCuraColors.current
    var query by remember { mutableStateOf("") }
    ScreenBody {
        ScreenHeader("Add Food", onBack = { nav.popBackStack() })
        OutlinedTextField(
            value = query, onValueChange = { query = it },
            placeholder = { Text("Search food") },
            leadingIcon = { Icon(Icons.Filled.Search, contentDescription = null) },
            modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(24.dp), singleLine = true
        )
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Box(Modifier.weight(1f)) {
                SecondaryButton("Photo", onClick = { })
            }
            Box(Modifier.weight(1f)) {
                SecondaryButton("Barcode", onClick = { })
            }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(18.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Filled.CameraAlt, contentDescription = null, tint = BrandViolet, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(6.dp))
                Text("Snap a meal", style = MaterialTheme.typography.labelMedium, color = colors.textSecondary)
            }
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Filled.QrCodeScanner, contentDescription = null, tint = BrandViolet, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(6.dp))
                Text("Scan barcode", style = MaterialTheme.typography.labelMedium, color = colors.textSecondary)
            }
        }
        SectionHeader("Recent foods")
        listOf(
            "Greek yogurt bowl" to "420 kcal", "Grilled chicken quinoa" to "610 kcal",
            "Apple & peanut butter" to "190 kcal", "Salmon & greens" to "640 kcal"
        ).forEach { (t, s) ->
            FemCuraCard(onClick = { nav.navigate(Routes.LOGGED_FOOD) }) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Text(t, style = MaterialTheme.typography.titleMedium, color = colors.textPrimary, maxLines = 2, overflow = TextOverflow.Ellipsis)
                        Text(s, style = MaterialTheme.typography.bodySmall, color = colors.textSecondary)
                    }
                    Box(
                        Modifier.size(38.dp).clip(CircleShape).background(BrandGradient),
                        contentAlignment = Alignment.Center
                    ) {
                        Icon(Icons.Filled.Add, contentDescription = "Add", tint = Color.White, modifier = Modifier.size(20.dp))
                    }
                }
            }
        }
    }
}

@Composable
fun MealPlanScreen(nav: NavController) {
    val colors = LocalFemCuraColors.current
    var day by remember { mutableIntStateOf(2) }
    ScreenBody {
        ScreenHeader("Meal Plan", onBack = { nav.popBackStack() })
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            listOf("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun").forEachIndexed { i, d ->
                SymptomChip(d, selected = day == i, onClick = { day = i }, modifier = Modifier.weight(1f))
            }
        }
        DummyData.meals.forEach { meal ->
            FemCuraCard(onClick = { nav.navigate(Routes.LOGGED_FOOD) }) {
                Column {
                    FemCuraImage(imageRes = meal.imageRes, height = 110.dp, contentDescription = meal.name)
                    Spacer(Modifier.height(10.dp))
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f)) {
                            Text(meal.name, style = MaterialTheme.typography.titleMedium, color = colors.textPrimary, maxLines = 2, overflow = TextOverflow.Ellipsis)
                            Text(meal.detail, style = MaterialTheme.typography.bodySmall, color = colors.textSecondary, maxLines = 2, overflow = TextOverflow.Ellipsis)
                        }
                        Text("${meal.kcal} kcal", style = MaterialTheme.typography.labelMedium, color = BrandViolet, maxLines = 1)
                    }
                }
            }
        }
        GradientButton("Regenerate week", onClick = { })
    }
}

@Composable
fun MacrosScreen(nav: NavController) {
    val colors = LocalFemCuraColors.current
    ScreenBody {
        ScreenHeader("Macros Detail", onBack = { nav.popBackStack() })
        FemCuraCard {
            Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.fillMaxWidth()) {
                ProgressRing(
                    progress = DummyData.CALORIES_EATEN.toFloat() / DummyData.CALORIE_TARGET,
                    centerTitle = "${DummyData.CALORIES_EATEN}",
                    centerSub = "of ${DummyData.CALORIE_TARGET} kcal"
                )
                Spacer(Modifier.height(16.dp))
                MacroBar("Protein", "62 / 95 g", 0.65f, BrandViolet)
                Spacer(Modifier.height(12.dp))
                MacroBar("Carbs", "118 / 190 g", 0.62f, PhaseFollicular)
                Spacer(Modifier.height(12.dp))
                MacroBar("Fats", "34 / 55 g", 0.62f, PhaseFertile)
                Spacer(Modifier.height(12.dp))
                MacroBar("Iron", "11 / 18 mg", 0.61f, PhasePeriod)
                Spacer(Modifier.height(12.dp))
                MacroBar("Folate", "310 / 400 mcg", 0.78f, PhaseLuteal)
                Spacer(Modifier.height(12.dp))
                MacroBar("Water", "4 / 8 glasses", 0.5f, PhaseFertile)
            }
        }
        GradientButton("Log food", trailingIcon = Icons.Filled.Add, onClick = { nav.navigate(Routes.ADD_FOOD) })
    }
}

@Composable
fun LoggedFoodScreen(nav: NavController) {
    val colors = LocalFemCuraColors.current
    ScreenBody {
        ScreenHeader("Logged Food", onBack = { nav.popBackStack() })
        DummyData.meals.forEach { meal ->
            FemCuraCard {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Text(meal.name, style = MaterialTheme.typography.titleMedium, color = colors.textPrimary, maxLines = 2, overflow = TextOverflow.Ellipsis)
                        Text(meal.detail, style = MaterialTheme.typography.bodySmall, color = colors.textSecondary, maxLines = 2, overflow = TextOverflow.Ellipsis)
                    }
                    Text("${meal.kcal} kcal", style = MaterialTheme.typography.labelMedium, color = BrandViolet, maxLines = 1)
                }
            }
        }
        GradientButton("Add more", trailingIcon = Icons.Filled.Add, onClick = { nav.navigate(Routes.ADD_FOOD) })
    }
}

@Composable
fun LanguageScreen(nav: NavController) {
    var selected by remember { mutableIntStateOf(0) }
    ScreenBody {
        ScreenHeader("Language", onBack = { nav.popBackStack() })
        listOf("English", "Urdu", "Arabic", "Hindi", "Spanish").forEachIndexed { i, l ->
            OptionRow(l, selected = selected == i, onClick = { selected = i })
        }
    }
}

@Composable
private fun LegalScreen(nav: NavController, title: String, body: List<Pair<String, String>>) {
    val colors = LocalFemCuraColors.current
    ScreenBody {
        ScreenHeader(title, onBack = { nav.popBackStack() })
        body.forEach { (h, p) ->
            Text(h, style = MaterialTheme.typography.titleLarge, color = colors.textPrimary, maxLines = 2, overflow = TextOverflow.Ellipsis)
            Text(p, style = MaterialTheme.typography.bodyMedium, color = colors.textSecondary)
        }
    }
}

@Composable
fun PrivacyScreen(nav: NavController) = LegalScreen(
    nav, "Privacy Policy",
    listOf(
        "Your data stays yours" to "Cycle, symptom and nutrition logs are stored to provide FemCura's predictions and Aria's personalised guidance. You can export or delete your data at any time from Settings.",
        "What we collect" to "Account details, cycle logs, symptoms, nutrition entries and app usage needed to run the service. Health Connect data is read only with your permission.",
        "Sharing" to "We never sell your health data. Data is shared only with processors that help run FemCura, under strict agreements."
    )
)

@Composable
fun TermsScreen(nav: NavController) = LegalScreen(
    nav, "Terms of Use",
    listOf(
        "Using FemCura" to "FemCura provides cycle tracking and wellness information. It is not a medical device and does not replace advice from your doctor.",
        "Subscriptions" to "FemCura+ renews automatically unless cancelled before the renewal date. Manage or cancel in your store account settings.",
        "Your responsibilities" to "Keep your account secure and use FemCura lawfully. Predictions are estimates and can vary."
    )
)

@Composable
fun AboutScreen(nav: NavController) {
    val colors = LocalFemCuraColors.current
    ScreenBody {
        ScreenHeader("About FemCura", onBack = { nav.popBackStack() })
        Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) { AppLogo(size = 96.dp) }
        Text(
            "FemCura",
            style = MaterialTheme.typography.displayMedium, color = colors.textPrimary,
            textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth()
        )
        Text(
            "Care for every cycle.",
            style = MaterialTheme.typography.bodyLarge, color = colors.textSecondary,
            textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth()
        )
        FemCuraCard {
            Column {
                SettingsRow(Icons.Filled.BarChart, "Version", "1.0", onClick = { })
                SettingsRow(Icons.Filled.Favorite, "Support", "support@femcura.app", onClick = { })
                SettingsRow(Icons.Filled.HealthAndSafety, "Website", "femcura.app", onClick = { })
            }
        }
    }
}

@Composable
fun HealthConnectScreen(nav: NavController) {
    val colors = LocalFemCuraColors.current
    var steps by remember { mutableStateOf(true) }
    var sleep by remember { mutableStateOf(true) }
    var weight by remember { mutableStateOf(false) }
    ScreenBody {
        ScreenHeader("Health Connect", onBack = { nav.popBackStack() })
        FemCuraImage(imageRes = R.drawable.img_insights_cycle, height = 160.dp, contentDescription = "Health Connect")
        Text(
            "Sync steps, sleep and weight so Aria's guidance fits your real day.",
            style = MaterialTheme.typography.bodyLarge, color = colors.textSecondary
        )
        FemCuraCard {
            Column {
                ToggleRow(Icons.Filled.BarChart, "Steps", "Daily activity", steps) { steps = it }
                ToggleRow(Icons.Filled.Notifications, "Sleep", "Sleep duration", sleep) { sleep = it }
                ToggleRow(Icons.Filled.Favorite, "Weight", "Body weight", weight) { weight = it }
            }
        }
        GradientButton("Connect", onClick = { nav.popBackStack() })
    }
}

@Composable
fun PregnancyHomeScreen(nav: NavController) {
    val colors = LocalFemCuraColors.current
    var kicks by remember { mutableIntStateOf(0) }
    ScreenBody {
        ScreenHeader("Pregnancy", onBack = { nav.popBackStack() })
        Box(
            Modifier.fillMaxWidth().clip(RoundedCornerShape(24.dp)).background(BrandGradient).padding(20.dp)
        ) {
            Column {
                Text("Week 12", style = MaterialTheme.typography.labelMedium, color = Color.White.copy(alpha = 0.85f))
                Text(
                    "Your baby is the size of a plum",
                    style = MaterialTheme.typography.headlineLarge, color = Color.White,
                    maxLines = 2, overflow = TextOverflow.Ellipsis
                )
                Text(
                    "First trimester · Due date 30 Jun 2027",
                    style = MaterialTheme.typography.bodyMedium, color = Color.White.copy(alpha = 0.9f)
                )
            }
        }
        FemCuraImage(imageRes = R.drawable.img_pregnancy_home, height = 190.dp, contentDescription = "Pregnancy")
        FemCuraCard {
            Column {
                Text("This week", style = MaterialTheme.typography.titleMedium, color = colors.textPrimary)
                Text(
                    "Tiny fingers and toes are formed, and reflexes are starting. Keep taking folate and rest when you need it.",
                    style = MaterialTheme.typography.bodyMedium, color = colors.textSecondary
                )
            }
        }
        FemCuraCard {
            Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.fillMaxWidth()) {
                Text("Kick counter", style = MaterialTheme.typography.titleMedium, color = colors.textPrimary)
                Spacer(Modifier.height(8.dp))
                Text("$kicks", style = MaterialTheme.typography.displayMedium, color = colors.textPrimary)
                Spacer(Modifier.height(12.dp))
                GradientButton("Count a kick", trailingIcon = Icons.Filled.Favorite, onClick = { kicks++ })
            }
        }
        GradientButton("Ask Aria", onClick = { nav.navigate(Routes.CHAT) })
    }
}
