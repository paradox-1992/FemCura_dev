package com.femcura.app.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Call
import androidx.compose.material.icons.filled.CallEnd
import androidx.compose.material.icons.filled.History
import androidx.compose.material.icons.filled.Mic
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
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
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.navigation.NavController
import com.femcura.app.data.DummyData
import com.femcura.app.R
import com.femcura.app.navigation.Routes
import com.femcura.app.ui.components.ArticleCard
import com.femcura.app.ui.components.AriaOrb
import com.femcura.app.ui.components.ChatBubble
import com.femcura.app.ui.components.FemCuraCard
import com.femcura.app.ui.components.GradientButton
import com.femcura.app.ui.components.MacroBar
import com.femcura.app.ui.components.OptionRow
import com.femcura.app.ui.components.FemCuraImage
import com.femcura.app.ui.components.ProgressDots
import com.femcura.app.ui.components.ProgressRing
import com.femcura.app.ui.components.ScreenBody
import com.femcura.app.ui.components.ScreenHeader
import com.femcura.app.ui.components.SectionHeader
import com.femcura.app.ui.components.SecondaryButton
import com.femcura.app.ui.components.SymptomChip
import com.femcura.app.ui.theme.BrandGradient
import com.femcura.app.ui.theme.BrandViolet
import com.femcura.app.ui.theme.LocalFemCuraColors
import com.femcura.app.ui.theme.PhaseFertile
import com.femcura.app.ui.theme.PhaseFollicular
import com.femcura.app.ui.theme.PhaseLuteal

// ---------------- Nutrition onboarding (goal/diet/activity/allergies/medical/height/weight/plan) ----------------

@Composable
fun NutritionOnboardingScreen(nav: NavController) {
    val colors = LocalFemCuraColors.current
    var step by remember { mutableIntStateOf(0) }
    var selected by remember { mutableIntStateOf(0) }
    val steps = listOf(
        "What is your nutrition goal?" to listOf("Eat for my cycle", "Lose weight gently", "Gain healthy weight", "Pregnancy nutrition"),
        "How do you eat?" to listOf("No restrictions", "Vegetarian", "Vegan", "Halal", "Gluten-free"),
        "How active are you?" to listOf("Lightly active", "Moderately active", "Very active", "Athlete"),
        "Any allergies?" to listOf("None", "Dairy", "Nuts", "Gluten", "Seafood"),
        "Any medical conditions?" to listOf("None", "PCOS", "Thyroid", "Diabetes", "Anaemia"),
        "Your height" to listOf("150 - 159 cm", "160 - 169 cm", "170 - 179 cm", "180+ cm"),
        "Your weight" to listOf("45 - 54 kg", "55 - 64 kg", "65 - 74 kg", "75+ kg")
    )
    if (step >= steps.size) {
        // Plan progress / result
        ScreenBody {
            Spacer(Modifier.height(24.dp))
            Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) {
                ProgressRing(
                    progress = 1f,
                    centerTitle = "${DummyData.CALORIE_TARGET}",
                    centerSub = "kcal / day"
                )
            }
            Text(
                "Your nutrition plan is ready",
                style = MaterialTheme.typography.headlineLarge,
                color = colors.textPrimary,
                textAlign = TextAlign.Center,
                modifier = Modifier.fillMaxWidth()
            )
            Text(
                "Meals matched to your luteal phase, with iron and folate covered.",
                style = MaterialTheme.typography.bodyLarge,
                color = colors.textSecondary,
                textAlign = TextAlign.Center
            )
            GradientButton("See my plan", onClick = {
                nav.navigate(Routes.NUTRITION) { popUpTo(Routes.NUTRITION_ONBOARDING) { inclusive = true } }
            })
        }
        return
    }
    val (title, options) = steps[step]
    ScreenBody {
        ScreenHeader("Nutrition plan", onBack = { if (step > 0) step-- else nav.popBackStack() })
        ProgressDots(total = steps.size, current = step)
        Spacer(Modifier.height(12.dp))
        Text(title, style = MaterialTheme.typography.headlineLarge, color = colors.textPrimary, maxLines = 2, overflow = TextOverflow.Ellipsis)
        Spacer(Modifier.height(8.dp))
        options.forEachIndexed { i, o ->
            OptionRow(o, selected = selected == i, onClick = { selected = i })
        }
        Spacer(Modifier.height(16.dp))
        GradientButton(if (step == steps.size - 1) "Create my plan" else "Continue", onClick = { step++; selected = 0 })
    }
}

@Composable
fun NutritionScreen(nav: NavController) {
    val colors = LocalFemCuraColors.current
    ScreenBody(bottomPadding = 110.dp) {
        ScreenHeader("Nutrition", onBack = { nav.navigate(Routes.HOME) })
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
                MacroBar("Iron", "11 / 18 mg", 0.61f, PhaseLuteal)
            }
        }
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Box(Modifier.weight(1f)) {
                GradientButton("Log food", trailingIcon = Icons.Filled.Add, onClick = { nav.navigate(Routes.ADD_FOOD) })
            }
            Box(Modifier.weight(1f)) {
                SecondaryButton("Macros", onClick = { nav.navigate(Routes.MACROS) })
            }
        }
        SectionHeader("Today's meals", onSeeAll = { nav.navigate(Routes.MEAL_PLAN) })
        DummyData.meals.forEach { meal ->
            FemCuraCard(onClick = { nav.navigate(Routes.LOGGED_FOOD) }) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Text(meal.name, style = MaterialTheme.typography.titleMedium, color = colors.textPrimary, maxLines = 2, overflow = TextOverflow.Ellipsis)
                        Text(meal.detail, style = MaterialTheme.typography.bodySmall, color = colors.textSecondary, maxLines = 2, overflow = TextOverflow.Ellipsis)
                    }
                    Text("${meal.kcal} kcal", style = MaterialTheme.typography.labelMedium, color = BrandViolet, maxLines = 1)
                }
            }
        }
        SectionHeader("Meal Plan", onSeeAll = { nav.navigate(Routes.MEAL_PLAN) })
        FemCuraCard(onClick = { nav.navigate(Routes.MEAL_PLAN) }) {
            Column {
                FemCuraImage(imageRes = R.drawable.img_article_nutrition, height = 120.dp, contentDescription = "Meal plan")
                Spacer(Modifier.height(10.dp))
                Text("Luteal-phase week plan", style = MaterialTheme.typography.titleMedium, color = colors.textPrimary, maxLines = 2, overflow = TextOverflow.Ellipsis)
                Text("7 days · iron & magnesium rich", style = MaterialTheme.typography.bodySmall, color = colors.textSecondary)
            }
        }
    }
}

// ---------------- Chat AI / Aria ----------------

@Composable
fun ChatIntroScreen(nav: NavController) {
    val colors = LocalFemCuraColors.current
    ScreenBody {
        Spacer(Modifier.height(24.dp))
        Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) {
            androidx.compose.foundation.Image(
                painter = androidx.compose.ui.res.painterResource(R.drawable.img_aria_avatar),
                contentDescription = "Aria, your FemCura companion",
                contentScale = androidx.compose.ui.layout.ContentScale.Crop,
                modifier = Modifier.size(150.dp).clip(CircleShape)
            )
        }
        Spacer(Modifier.height(16.dp))
        Text(
            "Meet Aria",
            style = MaterialTheme.typography.headlineLarge,
            color = colors.textPrimary,
            textAlign = TextAlign.Center,
            modifier = Modifier.fillMaxWidth()
        )
        Text(
            "Your FemCura companion. Ask anything about your cycle, symptoms, nutrition or pregnancy — Aria uses your logs to answer personally.",
            style = MaterialTheme.typography.bodyLarge,
            color = colors.textSecondary,
            textAlign = TextAlign.Center
        )
        Spacer(Modifier.height(16.dp))
        GradientButton("Chat with Aria", onClick = { nav.navigate(Routes.CHAT) })
        SecondaryButton("Talk to Aria", onClick = { nav.navigate(Routes.VOICE_CALL) })
    }
}

@Composable
fun ChatScreen(nav: NavController) {
    val colors = LocalFemCuraColors.current
    var input by remember { mutableStateOf("") }
    Column(Modifier.fillMaxSize().background(colors.background)) {
        Box(Modifier.padding(horizontal = 20.dp)) {
            ScreenHeader(
                "Aria · your FemCura companion",
                onBack = { nav.navigate(Routes.HOME) },
                trailing = {
                    Row {
                        Box(
                            Modifier.size(42.dp).clip(CircleShape).background(colors.surface)
                                .border(1.dp, colors.border, CircleShape)
                                .clickable { nav.navigate(Routes.CHAT_HISTORY) },
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(Icons.Filled.History, contentDescription = "Chat history", tint = colors.textPrimary, modifier = Modifier.size(20.dp))
                        }
                        Spacer(Modifier.width(8.dp))
                        Box(
                            Modifier.size(42.dp).clip(CircleShape).background(BrandGradient)
                                .clickable { nav.navigate(Routes.VOICE_CALL) },
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(Icons.Filled.Call, contentDescription = "Voice call", tint = Color.White, modifier = Modifier.size(20.dp))
                        }
                    }
                }
            )
        }
        Column(
            Modifier.weight(1f).padding(horizontal = 20.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            ChatBubble("Hi Ayesha, you are on cycle day 23, in your luteal phase. How are you feeling today?", fromUser = false)
            ChatBubble("A bit tired, and craving sweets.", fromUser = true)
            ChatBubble("That is common before your period. Try a protein-rich snack and a short walk — shall I suggest today's meals?", fromUser = false)
            Spacer(Modifier.height(4.dp))
            DummyData.chatSuggestions.take(2).forEach { s ->
                SymptomChip(s, selected = false, onClick = { input = s })
            }
        }
        Row(
            Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 12.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            OutlinedTextField(
                value = input,
                onValueChange = { input = it },
                placeholder = { Text("Ask Aria anything") },
                modifier = Modifier.weight(1f),
                shape = RoundedCornerShape(24.dp),
                singleLine = true
            )
            Spacer(Modifier.width(10.dp))
            Box(
                Modifier.size(50.dp).clip(CircleShape).background(BrandGradient)
                    .clickable { input = "" },
                contentAlignment = Alignment.Center
            ) {
                Icon(Icons.AutoMirrored.Filled.Send, contentDescription = "Send", tint = Color.White, modifier = Modifier.size(22.dp))
            }
            Spacer(Modifier.width(8.dp))
            Box(
                Modifier.size(50.dp).clip(CircleShape).background(colors.surface)
                    .border(1.dp, colors.border, CircleShape)
                    .clickable { nav.navigate(Routes.VOICE_CALL) },
                contentAlignment = Alignment.Center
            ) {
                Icon(Icons.Filled.Mic, contentDescription = "Voice", tint = colors.textPrimary, modifier = Modifier.size(22.dp))
            }
        }
        Spacer(Modifier.height(84.dp)) // clear floating tab bar
    }
}

@Composable
fun VoiceCallScreen(nav: NavController) {
    val colors = LocalFemCuraColors.current
    Column(
        Modifier.fillMaxSize().background(colors.background).padding(20.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Spacer(Modifier.height(36.dp))
        Text("Aria", style = MaterialTheme.typography.headlineLarge, color = colors.textPrimary)
        Text("Connected · 00:42", style = MaterialTheme.typography.bodyMedium, color = colors.textSecondary)
        Spacer(Modifier.height(36.dp))
        AriaOrb(size = 210.dp)
        Spacer(Modifier.height(36.dp))
        Text(
            "\"Tell me how you are feeling today, Ayesha.\"",
            style = MaterialTheme.typography.bodyLarge,
            color = colors.textSecondary,
            textAlign = TextAlign.Center
        )
        Spacer(Modifier.weight(1f))
        Row(horizontalArrangement = Arrangement.spacedBy(20.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(
                Modifier.size(60.dp).clip(CircleShape).background(colors.surface)
                    .border(1.dp, colors.border, CircleShape).clickable { },
                contentAlignment = Alignment.Center
            ) {
                Icon(Icons.Filled.Mic, contentDescription = "Mute", tint = colors.textPrimary, modifier = Modifier.size(26.dp))
            }
            Box(
                Modifier.size(72.dp).clip(CircleShape)
                    .background(Color(0xFFE63946))
                    .clickable { nav.popBackStack() },
                contentAlignment = Alignment.Center
            ) {
                Icon(Icons.Filled.CallEnd, contentDescription = "End call", tint = Color.White, modifier = Modifier.size(30.dp))
            }
            Box(
                Modifier.size(60.dp).clip(CircleShape).background(colors.surface)
                    .border(1.dp, colors.border, CircleShape).clickable { nav.navigate(Routes.CHAT) },
                contentAlignment = Alignment.Center
            ) {
                Icon(Icons.Filled.Call, contentDescription = "Speaker", tint = colors.textPrimary, modifier = Modifier.size(26.dp))
            }
        }
        Spacer(Modifier.height(28.dp))
    }
}

// ---------------- Insights ----------------

@Composable
fun InsightsScreen(nav: NavController) {
    val colors = LocalFemCuraColors.current
    var tab by remember { mutableIntStateOf(0) }
    ScreenBody(bottomPadding = 110.dp) {
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            Text(
                "Insights",
                style = MaterialTheme.typography.headlineSmall,
                color = colors.textPrimary,
                modifier = Modifier.weight(1f)
            )
            Box(
                Modifier.size(42.dp).clip(CircleShape).background(colors.surface)
                    .border(1.dp, colors.border, CircleShape)
                    .clickable { nav.navigate(Routes.SEARCH) },
                contentAlignment = Alignment.Center
            ) {
                Icon(Icons.Filled.Search, contentDescription = "Search", tint = colors.textPrimary, modifier = Modifier.size(20.dp))
            }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            listOf("For You", "Periods", "Nutrition").forEachIndexed { i, t ->
                SymptomChip(t, selected = tab == i, onClick = { tab = i })
            }
        }
        // Board rule: max 2 categories per screen feel, roomy cards.
        val cats = when (tab) {
            1 -> listOf("Periods", "Fertility")
            2 -> listOf("Nutrition", "Wellness")
            else -> listOf("For You", "Pregnancy")
        }
        cats.forEach { cat ->
            SectionHeader(cat, onSeeAll = { nav.navigate(Routes.CATEGORY) })
            LazyRow(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                items(DummyData.articles.shuffled().take(4)) { article ->
                    ArticleCard(article.title, article.category, article.readTime, onClick = { nav.navigate(Routes.ARTICLE_DETAIL) }, imageRes = article.imageRes)
                }
            }
        }
        SectionHeader("All categories")
        DummyData.insightCategories.chunked(3).forEach { row ->
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                row.forEach { c ->
                    SymptomChip(c, selected = false, onClick = { nav.navigate(Routes.CATEGORY) }, modifier = Modifier.weight(1f))
                }
                repeat(3 - row.size) { Spacer(Modifier.weight(1f)) }
            }
        }
    }
}
