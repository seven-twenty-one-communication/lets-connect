package com.letsconnect.app.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.HourglassTop
import androidx.compose.material.icons.rounded.PhoneCallback
import androidx.compose.material.icons.rounded.Verified
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.letsconnect.app.data.model.HostApplicationStatus
import com.letsconnect.app.ui.theme.LetsConnectThemeExtras
import com.letsconnect.app.ui.theme.MonoFontFamily
import com.letsconnect.app.ui.theme.adaptiveMetrics
import com.letsconnect.app.ui.viewmodel.LetsConnectUiState

private data class HostTimeSlotOption(
    val id: String,
    val emoji: String,
    val title: String,
    val hours: String
)

private val HOST_GENDERS = listOf("Female", "Male", "Other")

private val HOST_LANGUAGES = listOf(
    "Hindi", "English", "Marathi", "Tamil", "Telugu", "Bengali", "Punjabi", "Kannada"
)

private val HOST_TIME_SLOTS = listOf(
    HostTimeSlotOption("Morning (8 AM - 12 PM)", "🌅", "Morning", "8 AM – 12 PM"),
    HostTimeSlotOption("Afternoon (12 PM - 5 PM)", "☀️", "Afternoon", "12 PM – 5 PM"),
    HostTimeSlotOption("Evening (5 PM - 9 PM)", "🌆", "Evening", "5 PM – 9 PM"),
    HostTimeSlotOption("Late Night (9 PM - 1 AM)", "🌙", "Late Night", "9 PM – 1 AM")
)

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun HostPortalScreen(
    uiState: LetsConnectUiState,
    onBack: () -> Unit,
    onSubmitRegistration: (fullName: String, gender: String, languages: List<String>, timeSlots: List<String>) -> Unit,
    onApproveHostDemo: () -> Unit,
    onSetHostOnline: (Boolean) -> Unit,
    onSimulateIncomingCall: () -> Unit
) {
    val session = uiState.session ?: return
    val colorScheme = MaterialTheme.colorScheme
    val extras = LetsConnectThemeExtras.colors

    val hostStatus = session.hostStatus
    val savedReg = session.hostRegistration

    var fullName by rememberSaveable(session.userId) {
        mutableStateOf(savedReg?.fullName ?: session.nickname)
    }
    var selectedGender by rememberSaveable(session.userId) {
        mutableStateOf(savedReg?.gender ?: "")
    }
    var selectedLanguages by remember(session.userId) {
        mutableStateOf(savedReg?.languages ?: listOf("Hindi"))
    }
    var selectedTimeSlots by remember(session.userId) {
        mutableStateOf(savedReg?.timeSlots ?: emptyList())
    }
    var validationError by remember { mutableStateOf<String?>(null) }

    Scaffold(
        containerColor = colorScheme.background,
        contentWindowInsets = WindowInsets.safeDrawing,
        topBar = {
            Surface(
                color = colorScheme.surface,
                border = BorderStroke(1.dp, colorScheme.outlineVariant)
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 12.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    IconButton(
                        onClick = onBack,
                        modifier = Modifier.testTag("host_portal_back_button")
                    ) {
                        Icon(
                            imageVector = Icons.AutoMirrored.Rounded.ArrowBack,
                            contentDescription = "Back",
                            tint = colorScheme.onSurface
                        )
                    }
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "Host Portal",
                            style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.Bold),
                            color = colorScheme.onSurface,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                        Text(
                            text = when (hostStatus) {
                                HostApplicationStatus.APPROVED -> "Approved Host Dashboard"
                                HostApplicationStatus.PENDING_REVIEW -> "Application Under Review"
                                HostApplicationStatus.NOT_APPLIED -> "Simple Host Registration"
                            },
                            style = MaterialTheme.typography.bodySmall,
                            color = colorScheme.onSurfaceVariant,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                    Surface(
                        shape = RoundedCornerShape(50),
                        color = when (hostStatus) {
                            HostApplicationStatus.APPROVED -> extras.onlineGreenContainer
                            HostApplicationStatus.PENDING_REVIEW -> extras.coinGold.copy(alpha = 0.2f)
                            HostApplicationStatus.NOT_APPLIED -> colorScheme.secondaryContainer
                        },
                        border = BorderStroke(
                            1.dp,
                            when (hostStatus) {
                                HostApplicationStatus.APPROVED -> extras.onlineGreen
                                HostApplicationStatus.PENDING_REVIEW -> extras.coinGold
                                HostApplicationStatus.NOT_APPLIED -> colorScheme.secondary
                            }
                        )
                    ) {
                        Text(
                            text = when (hostStatus) {
                                HostApplicationStatus.APPROVED -> "✓ Approved"
                                HostApplicationStatus.PENDING_REVIEW -> "⏳ Pending"
                                HostApplicationStatus.NOT_APPLIED -> "Register"
                            },
                            style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
                            color = when (hostStatus) {
                                HostApplicationStatus.APPROVED -> extras.onOnlineGreenContainer
                                HostApplicationStatus.PENDING_REVIEW -> extras.coinGold
                                HostApplicationStatus.NOT_APPLIED -> colorScheme.onSecondaryContainer
                            },
                            maxLines = 1,
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp)
                        )
                    }
                }
            }
        }
    ) { innerPadding ->
        BoxWithConstraints(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding),
            contentAlignment = Alignment.TopCenter
        ) {
            val metrics = adaptiveMetrics()
            val slotColumns = if (metrics.maxWidth < 340.dp) 1 else 2

            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .widthIn(max = metrics.formMaxWidth)
                    .verticalScroll(rememberScrollState())
                    .padding(
                        horizontal = metrics.horizontalPadding,
                        vertical = metrics.verticalPadding
                    ),
                verticalArrangement = Arrangement.spacedBy(metrics.sectionSpacing)
            ) {
                when (hostStatus) {
                    HostApplicationStatus.NOT_APPLIED -> {
                        val heroBanner = @Composable {
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(22.dp))
                                    .background(
                                        Brush.horizontalGradient(
                                            listOf(colorScheme.primary, colorScheme.tertiary)
                                        )
                                    )
                                    .padding(metrics.cardPadding)
                            ) {
                                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                    Text(
                                        text = "Become a LetsConnect Host",
                                        style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.Bold),
                                        color = colorScheme.onPrimary
                                    )
                                    Text(
                                        text = "Register in 30 seconds. After you submit, our Admin team will review your details, decide your per-minute rate, and activate your Host Portal.",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = colorScheme.onPrimary.copy(alpha = 0.92f)
                                    )
                                }
                            }
                        }

                        val personalFields = @Composable {
                            Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
                                // 1. Name
                                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                    Text(
                                        text = "1. Your Name",
                                        style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.Bold),
                                        color = colorScheme.onSurface
                                    )
                                    OutlinedTextField(
                                        value = fullName,
                                        onValueChange = {
                                            fullName = it.take(50)
                                            validationError = null
                                        },
                                        placeholder = { Text("Enter your name") },
                                        singleLine = true,
                                        shape = RoundedCornerShape(14.dp),
                                        colors = OutlinedTextFieldDefaults.colors(
                                            focusedContainerColor = colorScheme.surfaceVariant,
                                            unfocusedContainerColor = colorScheme.surfaceVariant,
                                            focusedBorderColor = colorScheme.secondary,
                                            unfocusedBorderColor = colorScheme.outlineVariant
                                        ),
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .testTag("host_reg_name_input")
                                    )
                                }

                                // 2. Verified Mobile Number (Read-only, wraps safely on narrow phones)
                                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                    Text(
                                        text = "2. Mobile Number",
                                        style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.Bold),
                                        color = colorScheme.onSurface
                                    )
                                    Surface(
                                        shape = RoundedCornerShape(14.dp),
                                        color = colorScheme.surfaceVariant,
                                        border = BorderStroke(1.dp, extras.onlineGreen.copy(alpha = 0.6f))
                                    ) {
                                        FlowRow(
                                            modifier = Modifier
                                                .fillMaxWidth()
                                                .padding(horizontal = 14.dp, vertical = 12.dp),
                                            horizontalArrangement = Arrangement.SpaceBetween,
                                            verticalArrangement = Arrangement.spacedBy(8.dp)
                                        ) {
                                            Text(
                                                text = session.phoneNumber,
                                                style = MaterialTheme.typography.titleSmall.copy(
                                                    fontFamily = MonoFontFamily,
                                                    fontWeight = FontWeight.Bold
                                                ),
                                                color = colorScheme.onSurface
                                            )
                                            Surface(
                                                shape = RoundedCornerShape(50),
                                                color = extras.onlineGreenContainer
                                            ) {
                                                Row(
                                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
                                                    verticalAlignment = Alignment.CenterVertically,
                                                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                                                ) {
                                                    Icon(
                                                        imageVector = Icons.Rounded.Verified,
                                                        contentDescription = "Verified",
                                                        tint = extras.onlineGreen,
                                                        modifier = Modifier.size(14.dp)
                                                    )
                                                    Text(
                                                        text = "Already Verified",
                                                        style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
                                                        color = extras.onOnlineGreenContainer
                                                    )
                                                }
                                            }
                                        }
                                    }
                                }

                                // 3. Gender
                                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Text(
                                        text = "3. Gender",
                                        style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.Bold),
                                        color = colorScheme.onSurface
                                    )
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                                    ) {
                                        HOST_GENDERS.forEach { option ->
                                            val isSelected = selectedGender == option
                                            Surface(
                                                onClick = {
                                                    selectedGender = option
                                                    validationError = null
                                                },
                                                shape = RoundedCornerShape(50),
                                                color = if (isSelected) colorScheme.secondaryContainer else colorScheme.surfaceVariant,
                                                border = BorderStroke(
                                                    1.2.dp,
                                                    if (isSelected) colorScheme.secondary else colorScheme.outlineVariant
                                                ),
                                                modifier = Modifier
                                                    .weight(1f)
                                                    .height(48.dp)
                                                    .testTag("host_gender_${option.lowercase()}")
                                            ) {
                                                Box(contentAlignment = Alignment.Center) {
                                                    Text(
                                                        text = option,
                                                        style = MaterialTheme.typography.labelLarge.copy(
                                                            fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Medium
                                                        ),
                                                        color = if (isSelected) colorScheme.onSecondaryContainer else colorScheme.onSurfaceVariant,
                                                        maxLines = 1,
                                                        overflow = TextOverflow.Ellipsis
                                                    )
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }

                        val availabilityAndSubmitFields = @Composable {
                            Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
                                // 4. Languages You Speak
                                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Text(
                                        text = "4. Languages You Speak",
                                        style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.Bold),
                                        color = colorScheme.onSurface
                                    )
                                    FlowRow(
                                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                                        verticalArrangement = Arrangement.spacedBy(8.dp)
                                    ) {
                                        HOST_LANGUAGES.forEach { lang ->
                                            val isSelected = lang in selectedLanguages
                                            Surface(
                                                onClick = {
                                                    selectedLanguages = if (isSelected) {
                                                        selectedLanguages - lang
                                                    } else {
                                                        selectedLanguages + lang
                                                    }
                                                    validationError = null
                                                },
                                                shape = RoundedCornerShape(50),
                                                color = if (isSelected) colorScheme.secondaryContainer else colorScheme.surfaceVariant,
                                                border = BorderStroke(
                                                    1.dp,
                                                    if (isSelected) colorScheme.secondary else colorScheme.outlineVariant
                                                ),
                                                modifier = Modifier.testTag("host_lang_${lang.lowercase()}")
                                            ) {
                                                Text(
                                                    text = lang,
                                                    style = MaterialTheme.typography.labelLarge.copy(
                                                        fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Medium
                                                    ),
                                                    color = if (isSelected) colorScheme.onSecondaryContainer else colorScheme.onSurfaceVariant,
                                                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp)
                                                )
                                            }
                                        }
                                    }
                                }

                                // 5. Preferred Time Slot (responsive 1 or 2 columns)
                                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Text(
                                        text = "5. Preferred Time Slot",
                                        style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.Bold),
                                        color = colorScheme.onSurface
                                    )
                                    HOST_TIME_SLOTS.chunked(slotColumns).forEach { rowSlots ->
                                        Row(
                                            modifier = Modifier.fillMaxWidth(),
                                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                                        ) {
                                            rowSlots.forEach { slot ->
                                                val isSelected = slot.id in selectedTimeSlots
                                                Surface(
                                                    onClick = {
                                                        selectedTimeSlots = if (isSelected) {
                                                            selectedTimeSlots - slot.id
                                                        } else {
                                                            selectedTimeSlots + slot.id
                                                        }
                                                        validationError = null
                                                    },
                                                    shape = RoundedCornerShape(16.dp),
                                                    color = if (isSelected) colorScheme.secondaryContainer else colorScheme.surfaceVariant,
                                                    border = BorderStroke(
                                                        1.2.dp,
                                                        if (isSelected) colorScheme.secondary else colorScheme.outlineVariant
                                                    ),
                                                    modifier = Modifier
                                                        .weight(1f)
                                                        .testTag("host_slot_${slot.title.lowercase().replace(" ", "_")}")
                                                ) {
                                                    Column(
                                                        modifier = Modifier.padding(12.dp),
                                                        verticalArrangement = Arrangement.spacedBy(2.dp)
                                                    ) {
                                                        Text(
                                                            text = "${slot.emoji} ${slot.title}",
                                                            style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.Bold),
                                                            color = if (isSelected) colorScheme.onSecondaryContainer else colorScheme.onSurface,
                                                            maxLines = 1,
                                                            overflow = TextOverflow.Ellipsis
                                                        )
                                                        Text(
                                                            text = slot.hours,
                                                            style = MaterialTheme.typography.bodySmall,
                                                            color = colorScheme.onSurfaceVariant,
                                                            maxLines = 1,
                                                            overflow = TextOverflow.Ellipsis
                                                        )
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }

                                // Admin-Controlled Pricing Info
                                Surface(
                                    shape = RoundedCornerShape(14.dp),
                                    color = colorScheme.surfaceVariant,
                                    border = BorderStroke(1.dp, extras.coinGold.copy(alpha = 0.65f))
                                ) {
                                    Column(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .padding(12.dp),
                                        verticalArrangement = Arrangement.spacedBy(4.dp)
                                    ) {
                                        Text(
                                            text = "💰 Call Price & Host Payout",
                                            style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold),
                                            color = extras.coinGold
                                        )
                                        Text(
                                            text = "No need to choose a price — our Admin team decides your per-minute rate and payout when approving your host profile.",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = colorScheme.onSurfaceVariant
                                        )
                                    }
                                }

                                if (validationError != null) {
                                    Text(
                                        text = validationError!!,
                                        style = MaterialTheme.typography.bodySmall,
                                        color = colorScheme.error
                                    )
                                }

                                Button(
                                    onClick = {
                                        val cleanName = fullName.trim()
                                        when {
                                            cleanName.length < 2 -> validationError = "Please enter your name (at least 2 characters)."
                                            selectedGender.isEmpty() -> validationError = "Please select your gender."
                                            selectedLanguages.isEmpty() -> validationError = "Please select at least one language."
                                            selectedTimeSlots.isEmpty() -> validationError = "Please choose at least one preferred time slot."
                                            else -> {
                                                validationError = null
                                                onSubmitRegistration(cleanName, selectedGender, selectedLanguages, selectedTimeSlots)
                                            }
                                        }
                                    },
                                    shape = RoundedCornerShape(50),
                                    colors = ButtonDefaults.buttonColors(
                                        containerColor = colorScheme.primary,
                                        contentColor = colorScheme.onPrimary
                                    ),
                                    contentPadding = PaddingValues(vertical = 14.dp),
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .height(52.dp)
                                        .testTag("host_reg_submit_button")
                                ) {
                                    Text(
                                        text = "Submit Host Registration",
                                        style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.Bold)
                                    )
                                }
                            }
                        }

                        heroBanner()

                        if (metrics.useTwoPane) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(18.dp),
                                verticalAlignment = Alignment.Top
                            ) {
                                Surface(
                                    shape = RoundedCornerShape(24.dp),
                                    color = colorScheme.surface,
                                    border = BorderStroke(1.dp, colorScheme.outlineVariant),
                                    modifier = Modifier.weight(1f)
                                ) {
                                    Box(modifier = Modifier.padding(metrics.cardPadding)) {
                                        personalFields()
                                    }
                                }
                                Surface(
                                    shape = RoundedCornerShape(24.dp),
                                    color = colorScheme.surface,
                                    border = BorderStroke(1.dp, colorScheme.outlineVariant),
                                    modifier = Modifier.weight(1f)
                                ) {
                                    Box(modifier = Modifier.padding(metrics.cardPadding)) {
                                        availabilityAndSubmitFields()
                                    }
                                }
                            }
                        } else {
                            Surface(
                                shape = RoundedCornerShape(24.dp),
                                color = colorScheme.surface,
                                border = BorderStroke(1.dp, colorScheme.outlineVariant)
                            ) {
                                Column(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(metrics.cardPadding),
                                    verticalArrangement = Arrangement.spacedBy(14.dp)
                                ) {
                                    personalFields()
                                    availabilityAndSubmitFields()
                                }
                            }
                        }
                    }

                    HostApplicationStatus.PENDING_REVIEW -> {
                        val pendingHeroAndActions = @Composable {
                            Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
                                Surface(
                                    shape = RoundedCornerShape(24.dp),
                                    color = colorScheme.surface,
                                    border = BorderStroke(1.2.dp, extras.coinGold)
                                ) {
                                    Column(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .padding(24.dp),
                                        horizontalAlignment = Alignment.CenterHorizontally,
                                        verticalArrangement = Arrangement.spacedBy(10.dp)
                                    ) {
                                        Box(
                                            modifier = Modifier
                                                .size(68.dp)
                                                .clip(CircleShape)
                                                .background(extras.coinGold.copy(alpha = 0.2f)),
                                            contentAlignment = Alignment.Center
                                        ) {
                                            Icon(
                                                imageVector = Icons.Rounded.HourglassTop,
                                                contentDescription = "Under Review",
                                                tint = extras.coinGold,
                                                modifier = Modifier.size(34.dp)
                                            )
                                        }
                                        Text(
                                            text = "We'll Get Back to You Soon!",
                                            style = MaterialTheme.typography.headlineSmall.copy(fontWeight = FontWeight.Bold),
                                            color = colorScheme.onSurface,
                                            textAlign = TextAlign.Center
                                        )
                                        Text(
                                            text = "Thank you for registering as a LetsConnect Host. Our Admin team is reviewing your details and will approve your account & set your earning rate shortly.",
                                            style = MaterialTheme.typography.bodyMedium,
                                            color = colorScheme.onSurfaceVariant,
                                            textAlign = TextAlign.Center
                                        )
                                    }
                                }

                                Button(
                                    onClick = onBack,
                                    shape = RoundedCornerShape(50),
                                    colors = ButtonDefaults.buttonColors(
                                        containerColor = colorScheme.primary,
                                        contentColor = colorScheme.onPrimary
                                    ),
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .height(50.dp)
                                        .testTag("pending_back_to_app_button")
                                ) {
                                    Text("Back to App", style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.Bold))
                                }

                                Surface(
                                    shape = RoundedCornerShape(18.dp),
                                    color = colorScheme.surface,
                                    border = BorderStroke(1.dp, colorScheme.secondary.copy(alpha = 0.6f))
                                ) {
                                    Column(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .padding(14.dp),
                                        verticalArrangement = Arrangement.spacedBy(8.dp)
                                    ) {
                                        Text(
                                            text = "🧪 Admin Review Preview (MVP Demo)",
                                            style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold),
                                            color = colorScheme.secondary
                                        )
                                        Text(
                                            text = "In production, Admin approves hosts and assigns their call rate. Tap below to preview how the Approved Host Portal looks.",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = colorScheme.onSurfaceVariant
                                        )
                                        OutlinedButton(
                                            onClick = onApproveHostDemo,
                                            shape = RoundedCornerShape(50),
                                            border = BorderStroke(1.dp, colorScheme.secondary),
                                            colors = ButtonDefaults.outlinedButtonColors(contentColor = colorScheme.secondary),
                                            modifier = Modifier
                                                .fillMaxWidth()
                                                .height(48.dp)
                                                .testTag("demo_admin_approve_host_button")
                                        ) {
                                            Text("Simulate Admin Approval")
                                        }
                                    }
                                }
                            }
                        }

                        val submittedSummary = @Composable {
                            Surface(
                                shape = RoundedCornerShape(22.dp),
                                color = colorScheme.surface,
                                border = BorderStroke(1.dp, colorScheme.outlineVariant)
                            ) {
                                Column(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(metrics.cardPadding),
                                    verticalArrangement = Arrangement.spacedBy(10.dp)
                                ) {
                                    Text(
                                        text = "Your Submitted Details",
                                        style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                                        color = colorScheme.onSurface
                                    )
                                    HostSummaryRow("Name", savedReg?.fullName ?: session.nickname)
                                    HostSummaryRow("Mobile Number", "${session.phoneNumber} · ✓ Verified")
                                    HostSummaryRow("Gender", savedReg?.gender ?: "—")
                                    HostSummaryRow("Languages", savedReg?.languages?.joinToString(", ") ?: "—")
                                    HostSummaryRow("Time Slots", savedReg?.timeSlots?.joinToString(", ") ?: "—")
                                    HostSummaryRow("Host Rate", "Decided by Admin on approval")
                                }
                            }
                        }

                        if (metrics.useTwoPane) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(18.dp),
                                verticalAlignment = Alignment.Top
                            ) {
                                Box(modifier = Modifier.weight(1f)) { pendingHeroAndActions() }
                                Box(modifier = Modifier.weight(1f)) { submittedSummary() }
                            }
                        } else {
                            pendingHeroAndActions()
                            submittedSummary()
                        }
                    }

                    HostApplicationStatus.APPROVED -> {
                        val availabilityAndRate = @Composable {
                            Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
                                Box(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .clip(RoundedCornerShape(24.dp))
                                        .background(
                                            Brush.horizontalGradient(
                                                listOf(colorScheme.primary, colorScheme.tertiary)
                                            )
                                        )
                                        .padding(metrics.cardPadding)
                                ) {
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.SpaceBetween
                                    ) {
                                        Column(
                                            modifier = Modifier.weight(1f),
                                            verticalArrangement = Arrangement.spacedBy(4.dp)
                                        ) {
                                            Row(
                                                verticalAlignment = Alignment.CenterVertically,
                                                horizontalArrangement = Arrangement.spacedBy(5.dp)
                                            ) {
                                                Icon(
                                                    imageVector = Icons.Rounded.CheckCircle,
                                                    contentDescription = null,
                                                    tint = extras.onlineGreen,
                                                    modifier = Modifier.size(16.dp)
                                                )
                                                Text(
                                                    text = "APPROVED HOST",
                                                    style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
                                                    color = colorScheme.onPrimary
                                                )
                                            }
                                            Text(
                                                text = if (session.isHostOnline) "You are Online for Calls" else "You are Offline",
                                                style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                                                color = colorScheme.onPrimary
                                            )
                                            Text(
                                                text = if (session.isHostOnline) {
                                                    "Callers can now see your profile and call you 1-on-1."
                                                } else {
                                                    "Turn on the switch when you are ready to receive calls."
                                                },
                                                style = MaterialTheme.typography.bodySmall,
                                                color = colorScheme.onPrimary.copy(alpha = 0.9f)
                                            )
                                        }
                                        Spacer(modifier = Modifier.width(12.dp))
                                        Switch(
                                            checked = session.isHostOnline,
                                            onCheckedChange = onSetHostOnline,
                                            colors = SwitchDefaults.colors(
                                                checkedThumbColor = extras.onCoinGold,
                                                checkedTrackColor = extras.onlineGreen
                                            ),
                                            modifier = Modifier.testTag("host_online_switch")
                                        )
                                    }
                                }

                                Surface(
                                    shape = RoundedCornerShape(22.dp),
                                    color = colorScheme.surface,
                                    border = BorderStroke(1.dp, extras.coinGold.copy(alpha = 0.7f))
                                ) {
                                    Column(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .padding(metrics.cardPadding),
                                        verticalArrangement = Arrangement.spacedBy(6.dp)
                                    ) {
                                        Text(
                                            text = "ADMIN-ASSIGNED CALL RATE",
                                            style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
                                            color = extras.coinGold
                                        )
                                        Text(
                                            text = "🪙 ${session.hostRatePerMin} Coins / min · ${session.hostPayoutPercent}% Host Share",
                                            style = MaterialTheme.typography.titleLarge.copy(
                                                fontFamily = MonoFontFamily,
                                                fontWeight = FontWeight.Bold
                                            ),
                                            color = colorScheme.onSurface
                                        )
                                        Text(
                                            text = "Your per-minute rate and payout share are decided and managed by the LetsConnect Admin team.",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = colorScheme.onSurfaceVariant
                                        )
                                    }
                                }
                            }
                        }

                        val earningsAndProfile = @Composable {
                            Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
                                Surface(
                                    shape = RoundedCornerShape(22.dp),
                                    color = colorScheme.surface,
                                    border = BorderStroke(1.dp, colorScheme.outlineVariant)
                                ) {
                                    Column(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .padding(metrics.cardPadding),
                                        verticalArrangement = Arrangement.spacedBy(12.dp)
                                    ) {
                                        Text(
                                            text = "Your Host Earnings",
                                            style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                                            color = colorScheme.onSurface
                                        )
                                        Text(
                                            text = "${uiState.earnedCoins} Coins (≈ ₹${uiState.earnedCoins})",
                                            style = MaterialTheme.typography.headlineSmall.copy(
                                                fontFamily = MonoFontFamily,
                                                fontWeight = FontWeight.Bold
                                            ),
                                            color = extras.onlineGreen
                                        )
                                        OutlinedButton(
                                            onClick = onSimulateIncomingCall,
                                            shape = RoundedCornerShape(50),
                                            border = BorderStroke(1.dp, colorScheme.secondary.copy(alpha = 0.7f)),
                                            colors = ButtonDefaults.outlinedButtonColors(contentColor = colorScheme.secondary),
                                            modifier = Modifier
                                                .fillMaxWidth()
                                                .height(48.dp)
                                                .testTag("wallet_test_incoming_call_button")
                                        ) {
                                            Icon(Icons.Rounded.PhoneCallback, contentDescription = null, modifier = Modifier.size(18.dp))
                                            Spacer(modifier = Modifier.width(8.dp))
                                            Text("Preview Incoming Host Call")
                                        }
                                    }
                                }

                                Surface(
                                    shape = RoundedCornerShape(22.dp),
                                    color = colorScheme.surface,
                                    border = BorderStroke(1.dp, colorScheme.outlineVariant)
                                ) {
                                    Column(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .padding(metrics.cardPadding),
                                        verticalArrangement = Arrangement.spacedBy(10.dp)
                                    ) {
                                        Text(
                                            text = "Your Host Profile",
                                            style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                                            color = colorScheme.onSurface
                                        )
                                        HostSummaryRow("Name", savedReg?.fullName ?: session.nickname)
                                        HostSummaryRow("Mobile Number", "${session.phoneNumber} · ✓ Verified")
                                        if (savedReg != null) {
                                            HostSummaryRow("Gender", savedReg.gender)
                                            HostSummaryRow("Languages", savedReg.languages.joinToString(", "))
                                            HostSummaryRow("Time Slots", savedReg.timeSlots.joinToString(", "))
                                        }
                                    }
                                }
                            }
                        }

                        if (metrics.useTwoPane) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(18.dp),
                                verticalAlignment = Alignment.Top
                            ) {
                                Box(modifier = Modifier.weight(1f)) { availabilityAndRate() }
                                Box(modifier = Modifier.weight(1f)) { earningsAndProfile() }
                            }
                        } else {
                            availabilityAndRate()
                            earningsAndProfile()
                        }
                    }
                }

                Spacer(modifier = Modifier.height(16.dp))
            }
        }
    }
}

@Composable
private fun HostSummaryRow(label: String, value: String) {
    val colorScheme = MaterialTheme.colorScheme
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.Top
        ) {
            Text(
                text = label,
                style = MaterialTheme.typography.bodySmall,
                color = colorScheme.onSurfaceVariant,
                modifier = Modifier.weight(0.42f)
            )
            Spacer(modifier = Modifier.width(12.dp))
            Text(
                text = value,
                style = MaterialTheme.typography.bodySmall.copy(fontWeight = FontWeight.SemiBold),
                color = colorScheme.onSurface,
                textAlign = TextAlign.End,
                modifier = Modifier.weight(0.58f)
            )
        }
        HorizontalDivider(color = colorScheme.outlineVariant.copy(alpha = 0.45f))
    }
}
