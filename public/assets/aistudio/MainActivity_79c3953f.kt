package com.femcura.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.material3.Surface
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import com.femcura.app.navigation.FemCuraNav
import com.femcura.app.ui.theme.FemCuraTheme
import com.femcura.app.ui.theme.LocalFemCuraColors
import com.femcura.app.ui.theme.ThemeMode

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            // Default theme is LIGHT (white) per approved design board.
            var themeMode by remember { mutableStateOf(ThemeMode.LIGHT) }
            FemCuraTheme(mode = themeMode) {
                Surface(
                    modifier = Modifier.fillMaxSize().systemBarsPadding(),
                    color = LocalFemCuraColors.current.background
                ) {
                    FemCuraNav(
                        themeMode = themeMode,
                        onThemeModeChange = { themeMode = it }
                    )
                }
            }
        }
    }
}
