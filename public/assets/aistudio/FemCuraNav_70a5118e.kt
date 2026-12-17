package com.femcura.app.navigation

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.femcura.app.screens.AboutScreen
import com.femcura.app.screens.AddFoodScreen
import com.femcura.app.screens.AgeScreen
import com.femcura.app.screens.AppThemeScreen
import com.femcura.app.screens.ArticleDetailScreen
import com.femcura.app.screens.CalendarScreen
import com.femcura.app.screens.CategoryScreen
import com.femcura.app.screens.ChatHistoryScreen
import com.femcura.app.screens.ChatIntroScreen
import com.femcura.app.screens.ChatScreen
import com.femcura.app.screens.CreatingPlanScreen
import com.femcura.app.screens.CycleAnalysisScreen
import com.femcura.app.screens.CycleLengthScreen
import com.femcura.app.screens.EditPeriodDatesScreen
import com.femcura.app.screens.EditProfileScreen
import com.femcura.app.screens.ExitSurveyScreen
import com.femcura.app.screens.GeneralSettingScreen
import com.femcura.app.screens.GoalScreen
import com.femcura.app.screens.HealthConnectScreen
import com.femcura.app.screens.HomeScreen
import com.femcura.app.screens.InsightsScreen
import com.femcura.app.screens.LanguageScreen
import com.femcura.app.screens.LastPeriodScreen
import com.femcura.app.screens.LogPreviousCycleScreen
import com.femcura.app.screens.LogSymptomsScreen
import com.femcura.app.screens.LoggedFoodScreen
import com.femcura.app.screens.LoginScreen
import com.femcura.app.screens.MacrosScreen
import com.femcura.app.screens.MealPlanScreen
import com.femcura.app.screens.MyReportsScreen
import com.femcura.app.screens.NotificationPermissionScreen
import com.femcura.app.screens.NotificationsScreen
import com.femcura.app.screens.NutritionOnboardingScreen
import com.femcura.app.screens.NutritionScreen
import com.femcura.app.screens.NutritionSettingScreen
import com.femcura.app.screens.PaywallScreen
import com.femcura.app.screens.PeriodLengthScreen
import com.femcura.app.screens.PeriodsScreen
import com.femcura.app.screens.PeriodsSettingsScreen
import com.femcura.app.screens.PregnancyHomeScreen
import com.femcura.app.screens.PrivacyScreen
import com.femcura.app.screens.RateUsScreen
import com.femcura.app.screens.RemindersScreen
import com.femcura.app.screens.RestorePurchasesScreen
import com.femcura.app.screens.SearchScreen
import com.femcura.app.screens.SettingsScreen
import com.femcura.app.screens.SplashScreen
import com.femcura.app.screens.TermsScreen
import com.femcura.app.screens.TipDetailScreen
import com.femcura.app.screens.VoiceCallScreen
import com.femcura.app.screens.WelcomeScreen
import com.femcura.app.screens.WellnessPaywallScreen
import com.femcura.app.ui.components.FloatingPillTabBar
import com.femcura.app.ui.theme.LocalFemCuraColors
import com.femcura.app.ui.theme.ThemeMode

@Composable
fun FemCuraNav(
    themeMode: ThemeMode,
    onThemeModeChange: (ThemeMode) -> Unit
) {
    val nav = rememberNavController()
    val colors = LocalFemCuraColors.current
    val backStack by nav.currentBackStackEntryAsState()
    val currentRoute = backStack?.destination?.route

    Box(Modifier.fillMaxSize().background(colors.background)) {
        NavHost(navController = nav, startDestination = Routes.SPLASH) {
            // Onboarding
            composable(Routes.SPLASH) { SplashScreen(nav) }
            composable(Routes.WELCOME) { WelcomeScreen(nav) }
            composable(Routes.GOAL) { GoalScreen(nav) }
            composable(Routes.AGE) { AgeScreen(nav) }
            composable(Routes.LAST_PERIOD) { LastPeriodScreen(nav) }
            composable(Routes.PERIOD_LENGTH) { PeriodLengthScreen(nav) }
            composable(Routes.CYCLE_LENGTH) { CycleLengthScreen(nav) }
            composable(Routes.CREATING_PLAN) { CreatingPlanScreen(nav) }
            composable(Routes.NOTIFICATION_PERMISSION) { NotificationPermissionScreen(nav) }
            composable(Routes.PAYWALL) { PaywallScreen(nav) }
            composable(Routes.WELLNESS_PAYWALL) { WellnessPaywallScreen(nav) }
            composable(Routes.EXIT_SURVEY) { ExitSurveyScreen(nav) }
            composable(Routes.LOGIN) { LoginScreen(nav) }

            // Main tabs
            composable(Routes.HOME) { HomeScreen(nav) }
            composable(Routes.PERIODS) { PeriodsScreen(nav) }
            composable(Routes.NUTRITION) { NutritionScreen(nav) }
            composable(Routes.CHAT) { ChatScreen(nav) }
            composable(Routes.INSIGHTS) { InsightsScreen(nav) }

            // Main flow
            composable(Routes.CALENDAR) { CalendarScreen(nav) }
            composable(Routes.EDIT_PERIOD_DATES) { EditPeriodDatesScreen(nav) }
            composable(Routes.LOG_SYMPTOMS) { LogSymptomsScreen(nav) }
            composable(Routes.CYCLE_ANALYSIS) { CycleAnalysisScreen(nav) }
            composable(Routes.LOG_PREVIOUS_CYCLE) { LogPreviousCycleScreen(nav) }
            composable(Routes.NOTIFICATIONS) { NotificationsScreen(nav) }
            composable(Routes.SEARCH) { SearchScreen(nav) }

            // Nutrition
            composable(Routes.NUTRITION_ONBOARDING) { NutritionOnboardingScreen(nav) }
            composable(Routes.ADD_FOOD) { AddFoodScreen(nav) }
            composable(Routes.MEAL_PLAN) { MealPlanScreen(nav) }
            composable(Routes.MACROS) { MacrosScreen(nav) }
            composable(Routes.LOGGED_FOOD) { LoggedFoodScreen(nav) }

            // Chat / Aria
            composable(Routes.CHAT_INTRO) { ChatIntroScreen(nav) }
            composable(Routes.VOICE_CALL) { VoiceCallScreen(nav) }
            composable(Routes.CHAT_HISTORY) { ChatHistoryScreen(nav) }

            // Insights
            composable(Routes.ARTICLE_DETAIL) { ArticleDetailScreen(nav) }
            composable(Routes.CATEGORY) { CategoryScreen(nav) }
            composable(Routes.TIP_DETAIL) { TipDetailScreen(nav) }

            // Settings
            composable(Routes.SETTINGS) { SettingsScreen(nav, themeMode, onThemeModeChange) }
            composable(Routes.EDIT_PROFILE) { EditProfileScreen(nav) }
            composable(Routes.RESTORE_PURCHASES) { RestorePurchasesScreen(nav) }
            composable(Routes.MY_REPORTS) { MyReportsScreen(nav) }
            composable(Routes.PERIODS_SETTINGS) { PeriodsSettingsScreen(nav) }
            composable(Routes.GENERAL_SETTING) { GeneralSettingScreen(nav) }
            composable(Routes.NUTRITION_SETTING) { NutritionSettingScreen(nav) }
            composable(Routes.APP_THEME) { AppThemeScreen(nav, themeMode, onThemeModeChange) }
            composable(Routes.REMINDERS) { RemindersScreen(nav) }
            composable(Routes.RATE_US) { RateUsScreen(nav) }
            composable(Routes.LANGUAGE) { LanguageScreen(nav) }
            composable(Routes.PRIVACY) { PrivacyScreen(nav) }
            composable(Routes.TERMS) { TermsScreen(nav) }
            composable(Routes.ABOUT) { AboutScreen(nav) }
            composable(Routes.HEALTH_CONNECT) { HealthConnectScreen(nav) }
            composable(Routes.PREGNANCY_HOME) { PregnancyHomeScreen(nav) }
        }

        if (currentRoute in Routes.tabRoutes) {
            FloatingPillTabBar(
                currentRoute = currentRoute,
                onTabSelected = { tab ->
                    nav.navigate(tab.route) {
                        popUpTo(nav.graph.findStartDestination().id) { saveState = true }
                        launchSingleTop = true
                        restoreState = true
                    }
                },
                modifier = Modifier.align(Alignment.BottomCenter).padding(bottom = 18.dp)
            )
        }
    }
}
