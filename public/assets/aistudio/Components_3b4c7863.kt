package com.femcura.app.ui.components

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material.icons.filled.Image
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.femcura.app.R
import com.femcura.app.ui.theme.BrandGradient
import com.femcura.app.ui.theme.BrandViolet
import com.femcura.app.ui.theme.LocalFemCuraColors

/**
 * FemCura shared components — sizes/placement locked to the design board.
 * Screen horizontal padding 20dp, card padding 16-20dp, section gap 24dp,
 * element gap 12dp. Do not resize per-screen; change here only.
 */

@Composable
fun AppLogo(size: Dp = 72.dp, modifier: Modifier = Modifier) {
    // Exact final Feather Crescent icon (same artwork as launcher icon).
    Image(
        painter = painterResource(R.mipmap.ic_launcher),
        contentDescription = "FemCura logo",
        modifier = modifier.size(size).clip(RoundedCornerShape(size * 0.24f))
    )
}

/** Scrollable screen body with board padding. */
@Composable
fun ScreenBody(
    modifier: Modifier = Modifier,
    bottomPadding: Dp = 24.dp,
    content: @Composable () -> Unit
) {
    val colors = LocalFemCuraColors.current
    Column(
        modifier = modifier
            .fillMaxSize()
            .background(colors.background)
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 20.dp)
            .padding(top = 12.dp, bottom = bottomPadding),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) { content() }
}

/** Primary CTA: 56dp pill, brand gradient, white 16sp semibold text. */
@Composable
fun GradientButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    trailingIcon: ImageVector? = Icons.AutoMirrored.Filled.ArrowForward,
    enabled: Boolean = true
) {
    Box(
        modifier = modifier
            .fillMaxWidth()
            .height(56.dp)
            .clip(RoundedCornerShape(28.dp))
            .background(if (enabled) BrandGradient else Brush.linearGradient(listOf(Color.Gray, Color.Gray)))
            .clickable(enabled = enabled) { onClick() },
        contentAlignment = Alignment.Center
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(
                text,
                style = MaterialTheme.typography.labelLarge,
                color = Color.White,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
            if (trailingIcon != null) {
                Spacer(Modifier.width(8.dp))
                Icon(trailingIcon, contentDescription = null, tint = Color.White, modifier = Modifier.size(20.dp))
            }
        }
    }
}

@Composable
fun SecondaryButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    val colors = LocalFemCuraColors.current
    Box(
        modifier = modifier
            .fillMaxWidth()
            .height(56.dp)
            .clip(RoundedCornerShape(28.dp))
            .background(colors.surface)
            .border(1.dp, colors.border, RoundedCornerShape(28.dp))
            .clickable { onClick() },
        contentAlignment = Alignment.Center
    ) {
        Text(text, style = MaterialTheme.typography.labelLarge, color = colors.textPrimary)
    }
}

/** Standard card: radius 22dp, white/dark surface, subtle border. */
@Composable
fun FemCuraCard(
    modifier: Modifier = Modifier,
    onClick: (() -> Unit)? = null,
    contentPadding: PaddingValues = PaddingValues(18.dp),
    content: @Composable () -> Unit
) {
    val colors = LocalFemCuraColors.current
    var m = modifier
        .fillMaxWidth()
        .shadow(2.dp, RoundedCornerShape(22.dp))
        .clip(RoundedCornerShape(22.dp))
        .background(colors.surface)
        .border(1.dp, colors.border, RoundedCornerShape(22.dp))
    if (onClick != null) m = m.clickable { onClick() }
    Box(m.padding(contentPadding)) { content() }
}

/** Back arrow + title header (sub-screens). Title max 2 lines. */
@Composable
fun ScreenHeader(
    title: String,
    onBack: () -> Unit,
    modifier: Modifier = Modifier,
    trailing: @Composable (() -> Unit)? = null
) {
    val colors = LocalFemCuraColors.current
    Row(
        modifier = modifier.fillMaxWidth().padding(vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Box(
            Modifier.size(42.dp).clip(CircleShape).background(colors.surface)
                .border(1.dp, colors.border, CircleShape).clickable { onBack() },
            contentAlignment = Alignment.Center
        ) {
            Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = colors.textPrimary, modifier = Modifier.size(20.dp))
        }
        Spacer(Modifier.width(12.dp))
        Text(
            title,
            style = MaterialTheme.typography.headlineSmall,
            color = colors.textPrimary,
            maxLines = 2,
            overflow = TextOverflow.Ellipsis,
            modifier = Modifier.weight(1f)
        )
        if (trailing != null) trailing()
    }
}

/** Section title + optional See all (one arrow style everywhere). */
@Composable
fun SectionHeader(
    title: String,
    modifier: Modifier = Modifier,
    onSeeAll: (() -> Unit)? = null
) {
    val colors = LocalFemCuraColors.current
    Row(
        modifier = modifier.fillMaxWidth().padding(top = 12.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(
            title,
            style = MaterialTheme.typography.titleLarge,
            color = colors.textPrimary,
            maxLines = 2,
            overflow = TextOverflow.Ellipsis,
            modifier = Modifier.weight(1f)
        )
        if (onSeeAll != null) {
            Row(
                Modifier.clip(RoundedCornerShape(12.dp)).clickable { onSeeAll() }.padding(6.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text("See all", style = MaterialTheme.typography.labelMedium, color = BrandViolet)
                Icon(Icons.AutoMirrored.Filled.ArrowForward, contentDescription = null, tint = BrandViolet, modifier = Modifier.size(16.dp))
            }
        }
    }
}

/** Settings / list row: icon tile, title, subtitle, chevron. */
@Composable
fun SettingsRow(
    icon: ImageVector,
    title: String,
    subtitle: String? = null,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    iconTint: Color = BrandViolet
) {
    val colors = LocalFemCuraColors.current
    Row(
        modifier = modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp))
            .clickable { onClick() }.padding(vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Box(
            Modifier.size(44.dp).clip(RoundedCornerShape(14.dp)).background(colors.surfaceMuted),
            contentAlignment = Alignment.Center
        ) {
            Icon(icon, contentDescription = null, tint = iconTint, modifier = Modifier.size(22.dp))
        }
        Spacer(Modifier.width(14.dp))
        Column(Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.titleMedium, color = colors.textPrimary, maxLines = 2, overflow = TextOverflow.Ellipsis)
            if (subtitle != null) {
                Text(subtitle, style = MaterialTheme.typography.bodySmall, color = colors.textSecondary, maxLines = 2, overflow = TextOverflow.Ellipsis)
            }
        }
        Icon(Icons.Filled.ChevronRight, contentDescription = null, tint = colors.textSecondary, modifier = Modifier.size(22.dp))
    }
}

@Composable
fun ToggleRow(
    icon: ImageVector,
    title: String,
    subtitle: String? = null,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit
) {
    val colors = LocalFemCuraColors.current
    Row(
        Modifier.fillMaxWidth().padding(vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Box(
            Modifier.size(44.dp).clip(RoundedCornerShape(14.dp)).background(colors.surfaceMuted),
            contentAlignment = Alignment.Center
        ) {
            Icon(icon, contentDescription = null, tint = BrandViolet, modifier = Modifier.size(22.dp))
        }
        Spacer(Modifier.width(14.dp))
        Column(Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.titleMedium, color = colors.textPrimary, maxLines = 2, overflow = TextOverflow.Ellipsis)
            if (subtitle != null) {
                Text(subtitle, style = MaterialTheme.typography.bodySmall, color = colors.textSecondary, maxLines = 2, overflow = TextOverflow.Ellipsis)
            }
        }
        Switch(
            checked = checked,
            onCheckedChange = onCheckedChange,
            colors = SwitchDefaults.colors(
                checkedThumbColor = Color.White,
                checkedTrackColor = BrandViolet,
                uncheckedTrackColor = colors.surfaceMuted,
                uncheckedBorderColor = colors.border
            )
        )
    }
}

/** Selectable option row (onboarding / pickers). Selected = gradient border + check. */
@Composable
fun OptionRow(
    title: String,
    subtitle: String? = null,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    val colors = LocalFemCuraColors.current
    Row(
        modifier = modifier.fillMaxWidth()
            .clip(RoundedCornerShape(18.dp))
            .background(if (selected) colors.surfaceMuted else colors.surface)
            .border(
                width = if (selected) 2.dp else 1.dp,
                brush = if (selected) BrandGradient else Brush.linearGradient(listOf(colors.border, colors.border)),
                shape = RoundedCornerShape(18.dp)
            )
            .clickable { onClick() }
            .padding(horizontal = 18.dp, vertical = 16.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Column(Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.titleMedium, color = colors.textPrimary, maxLines = 2, overflow = TextOverflow.Ellipsis)
            if (subtitle != null) {
                Text(subtitle, style = MaterialTheme.typography.bodySmall, color = colors.textSecondary, maxLines = 2, overflow = TextOverflow.Ellipsis)
            }
        }
        if (selected) {
            Box(
                Modifier.size(26.dp).clip(CircleShape).background(BrandGradient),
                contentAlignment = Alignment.Center
            ) {
                Icon(Icons.Filled.Check, contentDescription = null, tint = Color.White, modifier = Modifier.size(16.dp))
            }
        }
    }
}

/** Symptom / mood chip. */
@Composable
fun SymptomChip(
    label: String,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    val colors = LocalFemCuraColors.current
    Box(
        modifier = modifier
            .clip(RoundedCornerShape(16.dp))
            .background(if (selected) BrandGradient else Brush.linearGradient(listOf(colors.surface, colors.surface)))
            .border(1.dp, if (selected) Color.Transparent else colors.border, RoundedCornerShape(16.dp))
            .clickable { onClick() }
            .padding(horizontal = 16.dp, vertical = 12.dp),
        contentAlignment = Alignment.Center
    ) {
        Text(
            label,
            style = MaterialTheme.typography.labelMedium,
            color = if (selected) Color.White else colors.textPrimary,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis
        )
    }
}

/** Small stat card (label + value). */
@Composable
fun StatCard(label: String, value: String, modifier: Modifier = Modifier) {
    val colors = LocalFemCuraColors.current
    FemCuraCard(modifier = modifier, contentPadding = PaddingValues(16.dp)) {
        Column {
            Text(label, style = MaterialTheme.typography.labelSmall, color = colors.textSecondary, maxLines = 2, overflow = TextOverflow.Ellipsis)
            Spacer(Modifier.height(4.dp))
            Text(value, style = MaterialTheme.typography.titleLarge, color = colors.textPrimary, maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
    }
}

/**
 * FemCura AI-generated image in the board's uniform frame.
 * Images live in res/drawable-nodpi (img_*) and are FemCura-owned.
 * Same frame size everywhere — board rule: uniform image frames.
 */
@Composable
fun FemCuraImage(
    imageRes: Int,
    modifier: Modifier = Modifier,
    height: Dp = 120.dp,
    contentDescription: String? = null
) {
    Image(
        painter = painterResource(imageRes),
        contentDescription = contentDescription,
        contentScale = ContentScale.Crop,
        modifier = modifier.fillMaxWidth().height(height).clip(RoundedCornerShape(16.dp))
    )
}

/** Fallback frame only where no image fits yet. */
@Composable
fun PlaceholderImage(
    modifier: Modifier = Modifier,
    height: Dp = 120.dp,
    label: String = "Image"
) {
    Box(
        modifier = modifier.fillMaxWidth().height(height)
            .clip(RoundedCornerShape(16.dp))
            .background(Brush.linearGradient(listOf(Color(0xFFE9E0FB), Color(0xFFFFE3D6)))),
        contentAlignment = Alignment.Center
    ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Icon(Icons.Filled.Image, contentDescription = null, tint = BrandViolet, modifier = Modifier.size(28.dp))
            Text(label, fontSize = 11.sp, color = BrandViolet)
        }
    }
}

/** Article card: uniform image frame, title max 2 lines with ellipsis. */
@Composable
fun ArticleCard(
    title: String,
    category: String,
    readTime: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    imageRes: Int = R.drawable.img_article_period
) {
    val colors = LocalFemCuraColors.current
    FemCuraCard(modifier = modifier.width(220.dp), onClick = onClick, contentPadding = PaddingValues(12.dp)) {
        Column {
            FemCuraImage(imageRes = imageRes, height = 110.dp, contentDescription = category)
            Spacer(Modifier.height(10.dp))
            Text(
                title,
                style = MaterialTheme.typography.titleSmall,
                color = colors.textPrimary,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis
            )
            Spacer(Modifier.height(4.dp))
            Text("$category · $readTime", style = MaterialTheme.typography.labelSmall, color = colors.textSecondary, maxLines = 1)
        }
    }
}

/** Chat bubble (Aria = surface, user = gradient). */
@Composable
fun ChatBubble(text: String, fromUser: Boolean, modifier: Modifier = Modifier) {
    val colors = LocalFemCuraColors.current
    Row(
        modifier = modifier.fillMaxWidth(),
        horizontalArrangement = if (fromUser) Arrangement.End else Arrangement.Start
    ) {
        Box(
            Modifier.fillMaxWidth(0.82f)
                .clip(
                    RoundedCornerShape(
                        topStart = 20.dp, topEnd = 20.dp,
                        bottomStart = if (fromUser) 20.dp else 6.dp,
                        bottomEnd = if (fromUser) 6.dp else 20.dp
                    )
                )
                .background(
                    if (fromUser) BrandGradient
                    else Brush.linearGradient(listOf(colors.surface, colors.surface))
                )
                .border(1.dp, if (fromUser) Color.Transparent else colors.border, RoundedCornerShape(20.dp))
                .padding(horizontal = 16.dp, vertical = 12.dp)
        ) {
            Text(
                text,
                style = MaterialTheme.typography.bodyMedium,
                color = if (fromUser) Color.White else colors.textPrimary
            )
        }
    }
}

/** Paywall plan card (visual, prices locked to board). */
@Composable
fun PaywallPlanCard(
    title: String,
    priceLine: String,
    subLine: String,
    badge: String?,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    val colors = LocalFemCuraColors.current
    Box(
        modifier = modifier
            .clip(RoundedCornerShape(20.dp))
            .background(if (selected) colors.surfaceMuted else colors.surface)
            .border(
                width = if (selected) 2.dp else 1.dp,
                brush = if (selected) BrandGradient else Brush.linearGradient(listOf(colors.border, colors.border)),
                shape = RoundedCornerShape(20.dp)
            )
            .clickable { onClick() }
            .padding(16.dp)
    ) {
        Column {
            if (badge != null) {
                Box(
                    Modifier.clip(RoundedCornerShape(99.dp)).background(BrandGradient)
                        .padding(horizontal = 10.dp, vertical = 4.dp)
                ) {
                    Text(badge, style = MaterialTheme.typography.labelSmall, color = Color.White, fontWeight = FontWeight.Bold)
                }
                Spacer(Modifier.height(8.dp))
            }
            Text(title, style = MaterialTheme.typography.titleMedium, color = colors.textPrimary, maxLines = 2, overflow = TextOverflow.Ellipsis)
            Spacer(Modifier.height(4.dp))
            Text(priceLine, style = MaterialTheme.typography.titleLarge, color = colors.textPrimary, maxLines = 2, overflow = TextOverflow.Ellipsis)
            Text(subLine, style = MaterialTheme.typography.bodySmall, color = colors.textSecondary, maxLines = 2, overflow = TextOverflow.Ellipsis)
        }
    }
}

/** Onboarding progress dots. */
@Composable
fun ProgressDots(total: Int, current: Int, modifier: Modifier = Modifier) {
    val colors = LocalFemCuraColors.current
    Row(modifier, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        repeat(total) { i ->
            Box(
                Modifier.height(6.dp)
                    .width(if (i == current) 24.dp else 8.dp)
                    .clip(RoundedCornerShape(99.dp))
                    .background(if (i <= current) BrandGradient else Brush.linearGradient(listOf(colors.border, colors.border)))
            )
        }
    }
}
