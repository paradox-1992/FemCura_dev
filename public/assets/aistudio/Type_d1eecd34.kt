package com.femcura.app.ui.theme

import androidx.compose.material3.Typography
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.googlefonts.Font
import androidx.compose.ui.text.googlefonts.GoogleFont
import androidx.compose.ui.unit.sp
import com.femcura.app.R

/**
 * Board fonts: Plus Jakarta Sans (body/UI) + DM Serif Display (brand/headings).
 * Loaded via downloadable Google Fonts provider; if the provider is
 * unavailable the system font is used as fallback automatically.
 * NOTE: res/values/font_certs.xml must contain the real provider
 * certificates — Android Studio generates them via
 * res/font > New > Font resource file > "Downloadable fonts" wizard.
 */
private val provider = GoogleFont.Provider(
    providerAuthority = "com.google.android.gms.fonts",
    providerPackage = "com.google.android.gms",
    certificates = R.array.com_google_android_gms_fonts_certs
)

val JakartaFamily = FontFamily(
    Font(GoogleFont("Plus Jakarta Sans"), provider, FontWeight.Normal),
    Font(GoogleFont("Plus Jakarta Sans"), provider, FontWeight.Medium),
    Font(GoogleFont("Plus Jakarta Sans"), provider, FontWeight.SemiBold),
    Font(GoogleFont("Plus Jakarta Sans"), provider, FontWeight.Bold),
    Font(GoogleFont("Plus Jakarta Sans"), provider, FontWeight.ExtraBold)
)

val SerifDisplayFamily = FontFamily(
    Font(GoogleFont("DM Serif Display"), provider, FontWeight.Normal)
)

/** Typography scale exactly as the board. Titles: max 2 lines + ellipsis at call sites. */
val FemCuraTypography = Typography(
    displayLarge = TextStyle( // brand / splash
        fontFamily = SerifDisplayFamily, fontWeight = FontWeight.Normal,
        fontSize = 40.sp, lineHeight = 44.sp
    ),
    displayMedium = TextStyle(
        fontFamily = SerifDisplayFamily, fontWeight = FontWeight.Normal,
        fontSize = 32.sp, lineHeight = 38.sp
    ),
    headlineLarge = TextStyle(
        fontFamily = SerifDisplayFamily, fontWeight = FontWeight.Normal,
        fontSize = 28.sp, lineHeight = 34.sp
    ),
    headlineMedium = TextStyle( // screen titles
        fontFamily = JakartaFamily, fontWeight = FontWeight.Bold,
        fontSize = 22.sp, lineHeight = 28.sp
    ),
    headlineSmall = TextStyle(
        fontFamily = JakartaFamily, fontWeight = FontWeight.Bold,
        fontSize = 20.sp, lineHeight = 26.sp
    ),
    titleLarge = TextStyle(
        fontFamily = JakartaFamily, fontWeight = FontWeight.Bold,
        fontSize = 18.sp, lineHeight = 24.sp
    ),
    titleMedium = TextStyle(
        fontFamily = JakartaFamily, fontWeight = FontWeight.SemiBold,
        fontSize = 16.sp, lineHeight = 22.sp
    ),
    titleSmall = TextStyle(
        fontFamily = JakartaFamily, fontWeight = FontWeight.SemiBold,
        fontSize = 14.sp, lineHeight = 20.sp
    ),
    bodyLarge = TextStyle(
        fontFamily = JakartaFamily, fontWeight = FontWeight.Normal,
        fontSize = 16.sp, lineHeight = 24.sp
    ),
    bodyMedium = TextStyle( // default body 15sp
        fontFamily = JakartaFamily, fontWeight = FontWeight.Normal,
        fontSize = 15.sp, lineHeight = 22.sp
    ),
    bodySmall = TextStyle( // secondary 13sp
        fontFamily = JakartaFamily, fontWeight = FontWeight.Normal,
        fontSize = 13.sp, lineHeight = 18.sp
    ),
    labelLarge = TextStyle( // button text 16sp semibold
        fontFamily = JakartaFamily, fontWeight = FontWeight.SemiBold,
        fontSize = 16.sp, lineHeight = 20.sp
    ),
    labelMedium = TextStyle(
        fontFamily = JakartaFamily, fontWeight = FontWeight.SemiBold,
        fontSize = 13.sp, lineHeight = 16.sp
    ),
    labelSmall = TextStyle( // captions 11-12sp
        fontFamily = JakartaFamily, fontWeight = FontWeight.Medium,
        fontSize = 12.sp, lineHeight = 16.sp
    )
)
