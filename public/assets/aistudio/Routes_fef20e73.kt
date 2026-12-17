package com.femcura.app.navigation

/** All navigation routes. Every button/arrow in the UI points to one of these. */
object Routes {
    // Onboarding
    const val SPLASH = "splash"
    const val WELCOME = "welcome"
    const val GOAL = "goal"
    const val AGE = "age"
    const val LAST_PERIOD = "last_period"
    const val PERIOD_LENGTH = "period_length"
    const val CYCLE_LENGTH = "cycle_length"
    const val CREATING_PLAN = "creating_plan"
    const val NOTIFICATION_PERMISSION = "notification_permission"
    const val PAYWALL = "paywall"
    const val WELLNESS_PAYWALL = "wellness_paywall"
    const val EXIT_SURVEY = "exit_survey"
    const val LOGIN = "login"

    // Main tabs
    const val HOME = "home"
    const val PERIODS = "periods"
    const val NUTRITION = "nutrition"
    const val CHAT = "chat"
    const val INSIGHTS = "insights"

    // Main flow
    const val CALENDAR = "calendar"
    const val EDIT_PERIOD_DATES = "edit_period_dates"
    const val LOG_SYMPTOMS = "log_symptoms"
    const val CYCLE_ANALYSIS = "cycle_analysis"
    const val LOG_PREVIOUS_CYCLE = "log_previous_cycle"
    const val NOTIFICATIONS = "notifications"
    const val SEARCH = "search"

    // Nutrition
    const val NUTRITION_ONBOARDING = "nutrition_onboarding"
    const val ADD_FOOD = "add_food"
    const val MEAL_PLAN = "meal_plan"
    const val MACROS = "macros"
    const val LOGGED_FOOD = "logged_food"

    // Chat / Aria
    const val CHAT_INTRO = "chat_intro"
    const val VOICE_CALL = "voice_call"
    const val CHAT_HISTORY = "chat_history"

    // Insights
    const val ARTICLE_DETAIL = "article_detail"
    const val CATEGORY = "category"
    const val TIP_DETAIL = "tip_detail"

    // Settings
    const val SETTINGS = "settings"
    const val EDIT_PROFILE = "edit_profile"
    const val RESTORE_PURCHASES = "restore_purchases"
    const val MY_REPORTS = "my_reports"
    const val PERIODS_SETTINGS = "periods_settings"
    const val GENERAL_SETTING = "general_setting"
    const val NUTRITION_SETTING = "nutrition_setting"
    const val APP_THEME = "app_theme"
    const val REMINDERS = "reminders"
    const val RATE_US = "rate_us"
    const val LANGUAGE = "language"
    const val PRIVACY = "privacy"
    const val TERMS = "terms"
    const val ABOUT = "about"
    const val HEALTH_CONNECT = "health_connect"
    const val PREGNANCY_HOME = "pregnancy_home"

    val tabRoutes = setOf(HOME, PERIODS, NUTRITION, CHAT, INSIGHTS)
}
