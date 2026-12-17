package com.femcura.app.data

import com.femcura.app.R

/**
 * Dummy data matching the approved board exactly.
 * December 2026 · Today 16 · Luteal Day 23 · last period 24 Nov ·
 * cycle 28 days · next period Dec 22 · ovulation Jan 5 ·
 * fertile Dec 31 - Jan 6 · nutrition target 1650 kcal · Ayesha Khan.
 * Replace with real repository/database later; UI must not change.
 */
object DummyData {
    const val PROFILE_NAME = "Ayesha Khan"
    const val TODAY_LABEL = "Tue, 16 Dec"
    const val PHASE_LABEL = "Luteal phase"
    const val CYCLE_DAY = 23
    const val CYCLE_LENGTH = 28
    const val LAST_PERIOD = "24 Nov"
    const val NEXT_PERIOD = "22 Dec"
    const val NEXT_PERIOD_IN = "Period in 6 days"
    const val OVULATION = "5 Jan"
    const val FERTILE_WINDOW = "31 Dec - 6 Jan"
    const val CALORIE_TARGET = 1650
    const val CALORIES_EATEN = 920

    val symptoms = listOf(
        "Cramps", "Headache", "Bloating", "Acne", "Back pain", "Breast tenderness",
        "Fatigue", "Mood swings", "Cravings", "Insomnia", "Nausea", "Spotting"
    )
    val moods = listOf("Happy", "Calm", "Sensitive", "Irritable", "Anxious", "Sad", "Energetic", "Tired")
    val flows = listOf("None", "Spotting", "Light", "Medium", "Heavy")

    data class Article(val title: String, val category: String, val readTime: String, val imageRes: Int)

    val articles = listOf(
        Article("Why your luteal phase makes you crave comfort food", "Periods", "4 min read", R.drawable.img_article_period),
        Article("Understanding your fertile window, day by day", "Fertility", "5 min read", R.drawable.img_insights_cycle),
        Article("Iron-rich meals for heavy period days", "Nutrition", "3 min read", R.drawable.img_article_nutrition),
        Article("Sleep better in the week before your period", "Wellness", "4 min read", R.drawable.img_article_sleep),
        Article("First trimester: what changes week by week", "Pregnancy", "6 min read", R.drawable.img_article_pregnancy),
        Article("How cycle syncing can shape your workouts", "Fitness", "4 min read", R.drawable.img_paywall_wellness),
        Article("PCOS signs you should not ignore", "Health", "5 min read", R.drawable.img_insights_mind),
        Article("Building a calm bedtime routine for better hormones", "Wellness", "3 min read", R.drawable.img_daily_tip)
    )

    val insightCategories = listOf(
        "For You", "Periods", "Fertility", "Pregnancy", "Nutrition", "Wellness",
        "Fitness", "Mental Health", "Sleep", "Skin", "Hormones", "Relationships"
    )

    data class Meal(val name: String, val detail: String, val kcal: Int, val imageRes: Int)
    val meals = listOf(
        Meal("Breakfast", "Greek yogurt, berries & granola", 420, R.drawable.img_meal_breakfast),
        Meal("Lunch", "Grilled chicken quinoa bowl", 610, R.drawable.img_meal_lunch),
        Meal("Snack", "Apple with peanut butter", 190, R.drawable.img_meal_breakfast),
        Meal("Dinner", "Salmon, greens & sweet potato", 640, R.drawable.img_meal_dinner)
    )

    val chatSuggestions = listOf(
        "Why am I so tired before my period?",
        "What should I eat in my luteal phase?",
        "Is my cycle length normal?",
        "Help me plan for pregnancy"
    )
}
