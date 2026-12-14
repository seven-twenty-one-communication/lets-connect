package com.letsconnect.app.ui

import android.Manifest
import android.content.pm.PackageManager
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.width
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.AccountBalanceWallet
import androidx.compose.material.icons.outlined.ChatBubbleOutline
import androidx.compose.material.icons.outlined.Explore
import androidx.compose.material.icons.rounded.AccountBalanceWallet
import androidx.compose.material.icons.rounded.ChatBubble
import androidx.compose.material.icons.rounded.Explore
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.NavigationRail
import androidx.compose.material3.NavigationRailItem
import androidx.compose.material3.NavigationRailItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.VerticalDivider
import androidx.compose.material3.windowsizeclass.WindowWidthSizeClass
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import androidx.navigation.toRoute
import com.letsconnect.app.R
import com.letsconnect.app.data.model.ListenerCompanion
import com.letsconnect.app.ui.components.RechargeBottomSheet
import com.letsconnect.app.ui.screens.CallScreen
import com.letsconnect.app.ui.screens.ChatDetailPane
import com.letsconnect.app.ui.screens.ChatDetailScreen
import com.letsconnect.app.ui.screens.ChatsListScreen
import com.letsconnect.app.ui.screens.DiscoverScreen
import com.letsconnect.app.ui.screens.HostPortalScreen
import com.letsconnect.app.ui.screens.IncomingCallScreen
import com.letsconnect.app.ui.screens.LoginScreen
import com.letsconnect.app.ui.screens.WalletProfileScreen
import com.letsconnect.app.ui.viewmodel.LetsConnectUiState
import com.letsconnect.app.ui.viewmodel.LetsConnectViewModel
import kotlinx.serialization.Serializable

@Serializable
private data object LoginRoute

@Serializable
private data object MainShellRoute

@Serializable
private data object HostPortalRoute

@Serializable
private data object CallRoute

@Serializable
private data object IncomingCallRoute

@Serializable
private data class ChatRoute(val companionId: String)

private data class NavTab(
    val labelRes: Int,
    val selectedIcon: ImageVector,
    val unselectedIcon: ImageVector,
    val testTag: String
)

@Composable
fun LetsConnectApp(
    widthSizeClass: WindowWidthSizeClass,
    viewModel: LetsConnectViewModel = viewModel()
) {
    val uiState by viewModel.uiState.collectAsStateWithLifecycle()
    val navController = rememberNavController()
    val snackbarHostState = remember { SnackbarHostState() }
    val context = LocalContext.current

    var pendingAudioAction by remember { mutableStateOf<(() -> Unit)?>(null) }

    val audioPermissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { _ ->
        pendingAudioAction?.invoke()
        pendingAudioAction = null
    }

    fun runWithAudioPermission(action: () -> Unit) {
        val granted = ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.RECORD_AUDIO
        ) == PackageManager.PERMISSION_GRANTED
        if (granted) {
            action()
        } else {
            pendingAudioAction = action
            audioPermissionLauncher.launch(Manifest.permission.RECORD_AUDIO)
        }
    }

    val isSignedIn = uiState.session != null
    LaunchedEffect(isSignedIn) {
        if (isSignedIn) {
            navController.navigate(MainShellRoute) {
                popUpTo(LoginRoute) { inclusive = true }
                launchSingleTop = true
            }
        } else {
            navController.navigate(LoginRoute) {
                popUpTo(0) { inclusive = true }
                launchSingleTop = true
            }
        }
    }

    LaunchedEffect(uiState.incomingCall) {
        if (uiState.incomingCall != null) {
            navController.navigate(IncomingCallRoute) {
                launchSingleTop = true
            }
        }
    }

    LaunchedEffect(uiState.statusSnackbar) {
        val msg = uiState.statusSnackbar
        if (msg != null) {
            snackbarHostState.showSnackbar(msg)
            viewModel.clearSnackbar()
        }
    }

    fun startCompanionCall(companion: ListenerCompanion) {
        runWithAudioPermission {
            viewModel.startCall(companion) {
                navController.navigate(CallRoute) {
                    launchSingleTop = true
                }
            }
        }
    }

    NavHost(
        navController = navController,
        startDestination = LoginRoute
    ) {
        composable<LoginRoute> {
            LoginScreen(
                uiState = uiState,
                onSendOtp = viewModel::sendOtp,
                onVerifyOtp = viewModel::verifyOtp,
                onEditPhone = viewModel::editPhoneNumber
            )
        }

        composable<MainShellRoute> {
            MainShell(
                widthSizeClass = widthSizeClass,
                snackbarHostState = snackbarHostState,
                uiState = uiState,
                onSelectCategory = viewModel::selectCategory,
                onSelectLanguage = viewModel::selectLanguage,
                onToggleVoiceIntro = viewModel::toggleVoicePreview,
                onOpenChat = { companion ->
                    navController.navigate(ChatRoute(companion.id))
                },
                onSendChatMessage = viewModel::sendChatMessage,
                onCallCompanion = ::startCompanionCall,
                onOpenRecharge = { viewModel.openRechargeSheet(10) },
                onOpenHostPortal = {
                    navController.navigate(HostPortalRoute) {
                        launchSingleTop = true
                    }
                },
                onRequestPayout = viewModel::requestUpiPayout,
                onSimulateIncomingCall = viewModel::simulateIncomingCall,
                onSignOut = viewModel::signOut
            )
        }

        composable<HostPortalRoute> {
            HostPortalScreen(
                uiState = uiState,
                onBack = { navController.popBackStack(route = HostPortalRoute, inclusive = true) },
                onSubmitRegistration = viewModel::submitHostRegistration,
                onApproveHostDemo = { viewModel.approveHostAsAdminPreview() },
                onSetHostOnline = viewModel::setHostOnline,
                onSimulateIncomingCall = viewModel::simulateIncomingCall
            )
        }

        composable<ChatRoute> { backStackEntry ->
            val route = backStackEntry.toRoute<ChatRoute>()
            val companion = uiState.companions.firstOrNull { it.id == route.companionId }
            if (companion != null) {
                ChatDetailScreen(
                    companion = companion,
                    messages = uiState.chatsByCompanionId[companion.id].orEmpty(),
                    onBack = { navController.popBackStack(route = route, inclusive = true) },
                    onStartCall = { startCompanionCall(companion) },
                    onSendMessage = { text -> viewModel.sendChatMessage(companion, text) }
                )
            } else {
                LaunchedEffect(route) {
                    navController.popBackStack(route = route, inclusive = true)
                }
            }
        }

        composable<CallRoute> {
            val activeCall = uiState.activeCall
            var lastRenderedCall by remember { mutableStateOf(activeCall) }
            if (activeCall != null) {
                lastRenderedCall = activeCall
            }

            LaunchedEffect(activeCall == null) {
                if (activeCall == null) {
                    navController.popBackStack(route = CallRoute, inclusive = true)
                }
            }

            val displayCall = activeCall ?: lastRenderedCall
            if (displayCall != null) {
                CallScreen(
                    callState = displayCall,
                    coinBalance = uiState.coinBalance,
                    virtualGifts = uiState.virtualGifts,
                    onToggleMute = viewModel::toggleCallMute,
                    onToggleSpeaker = viewModel::toggleCallSpeaker,
                    onSendGift = viewModel::sendVirtualGift,
                    onReportAndBlock = {
                        viewModel.reportAndBlockActiveCompanion()
                    },
                    onEndCall = {
                        viewModel.endActiveCall()
                    }
                )
            }
        }

        composable<IncomingCallRoute> {
            val offer = uiState.incomingCall
            var lastRenderedOffer by remember { mutableStateOf(offer) }
            if (offer != null) {
                lastRenderedOffer = offer
            }

            LaunchedEffect(offer == null) {
                if (offer == null) {
                    navController.popBackStack(route = IncomingCallRoute, inclusive = true)
                }
            }

            val displayOffer = offer ?: lastRenderedOffer
            if (displayOffer != null) {
                IncomingCallScreen(
                    offer = displayOffer,
                    onAccept = {
                        runWithAudioPermission {
                            viewModel.acceptIncomingCall {
                                navController.navigate(CallRoute) {
                                    popUpTo(IncomingCallRoute) { inclusive = true }
                                    launchSingleTop = true
                                }
                            }
                        }
                    },
                    onDecline = {
                        viewModel.declineIncomingCall()
                    }
                )
            }
        }
    }

    val requiredCoins = uiState.rechargeRequiredCoins
    if (requiredCoins != null) {
        RechargeBottomSheet(
            requiredCoins = requiredCoins,
            currentBalance = uiState.coinBalance,
            packages = uiState.coinPackages,
            onPurchase = viewModel::purchaseCoinPack,
            onDismiss = viewModel::dismissRechargeSheet
        )
    }
}

@Composable
private fun MainShell(
    widthSizeClass: WindowWidthSizeClass,
    snackbarHostState: SnackbarHostState,
    uiState: LetsConnectUiState,
    onSelectCategory: (Int?) -> Unit,
    onSelectLanguage: (String) -> Unit,
    onToggleVoiceIntro: (ListenerCompanion) -> Unit,
    onOpenChat: (ListenerCompanion) -> Unit,
    onSendChatMessage: (ListenerCompanion, String) -> Unit,
    onCallCompanion: (ListenerCompanion) -> Unit,
    onOpenRecharge: () -> Unit,
    onOpenHostPortal: () -> Unit,
    onRequestPayout: (String) -> Unit,
    onSimulateIncomingCall: () -> Unit,
    onSignOut: () -> Unit
) {
    var selectedTab by rememberSaveable { mutableIntStateOf(0) }
    var splitChatCompanionId by rememberSaveable { mutableStateOf<String?>(null) }
    val useRail = widthSizeClass != WindowWidthSizeClass.Compact
    val useChatSplitPane = widthSizeClass == WindowWidthSizeClass.Expanded
    val colorScheme = MaterialTheme.colorScheme

    val tabs = remember {
        listOf(
            NavTab(R.string.nav_discover, Icons.Rounded.Explore, Icons.Outlined.Explore, "tab_discover"),
            NavTab(R.string.nav_chats, Icons.Rounded.ChatBubble, Icons.Outlined.ChatBubbleOutline, "tab_chats"),
            NavTab(R.string.nav_wallet, Icons.Rounded.AccountBalanceWallet, Icons.Outlined.AccountBalanceWallet, "tab_wallet")
        )
    }

    Scaffold(
        containerColor = colorScheme.background,
        contentWindowInsets = WindowInsets.safeDrawing,
        snackbarHost = { SnackbarHost(hostState = snackbarHostState) },
        bottomBar = {
            if (!useRail) {
                Column {
                    HorizontalDivider(
                        thickness = 1.dp,
                        color = colorScheme.outlineVariant.copy(alpha = 0.7f)
                    )
                    NavigationBar(containerColor = colorScheme.surface) {
                        tabs.forEachIndexed { index, tab ->
                            val selected = selectedTab == index
                            NavigationBarItem(
                                selected = selected,
                                onClick = { selectedTab = index },
                                icon = {
                                    Icon(
                                        imageVector = if (selected) tab.selectedIcon else tab.unselectedIcon,
                                        contentDescription = stringResource(id = tab.labelRes)
                                    )
                                },
                                label = { Text(stringResource(id = tab.labelRes)) },
                                colors = NavigationBarItemDefaults.colors(
                                    selectedIconColor = colorScheme.secondary,
                                    selectedTextColor = colorScheme.secondary,
                                    indicatorColor = colorScheme.secondaryContainer,
                                    unselectedIconColor = colorScheme.onSurfaceVariant,
                                    unselectedTextColor = colorScheme.onSurfaceVariant
                                ),
                                modifier = Modifier.testTag(tab.testTag)
                            )
                        }
                    }
                }
            }
        }
    ) { innerPadding ->
        Row(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
        ) {
            if (useRail) {
                NavigationRail(
                    containerColor = colorScheme.surface,
                    modifier = Modifier.fillMaxHeight()
                ) {
                    tabs.forEachIndexed { index, tab ->
                        val selected = selectedTab == index
                        NavigationRailItem(
                            selected = selected,
                            onClick = { selectedTab = index },
                            icon = {
                                Icon(
                                    imageVector = if (selected) tab.selectedIcon else tab.unselectedIcon,
                                    contentDescription = stringResource(id = tab.labelRes)
                                )
                            },
                            label = { Text(stringResource(id = tab.labelRes)) },
                            colors = NavigationRailItemDefaults.colors(
                                selectedIconColor = colorScheme.secondary,
                                selectedTextColor = colorScheme.secondary,
                                indicatorColor = colorScheme.secondaryContainer,
                                unselectedIconColor = colorScheme.onSurfaceVariant,
                                unselectedTextColor = colorScheme.onSurfaceVariant
                            ),
                            modifier = Modifier.testTag(tab.testTag)
                        )
                    }
                }
                VerticalDivider(
                    thickness = 1.dp,
                    color = colorScheme.outlineVariant.copy(alpha = 0.7f)
                )
            }

            Box(modifier = Modifier.weight(1f)) {
                when (selectedTab) {
                    0 -> DiscoverScreen(
                        uiState = uiState,
                        onSelectCategory = onSelectCategory,
                        onSelectLanguage = onSelectLanguage,
                        onToggleVoiceIntro = onToggleVoiceIntro,
                        onOpenChat = { companion ->
                            if (useChatSplitPane) {
                                splitChatCompanionId = companion.id
                                selectedTab = 1
                            } else {
                                onOpenChat(companion)
                            }
                        },
                        onCallCompanion = onCallCompanion,
                        onOpenRecharge = onOpenRecharge,
                        onOpenHostPortal = onOpenHostPortal,
                        onSimulateIncomingCall = onSimulateIncomingCall
                    )
                    1 -> {
                        if (useChatSplitPane) {
                            // Canonical Tablet List-Detail Split View for Chats
                            val visibleCompanions = uiState.companions.filter { it.id !in uiState.blockedIds }
                            val activeCompanion = visibleCompanions.firstOrNull { it.id == splitChatCompanionId }
                                ?: visibleCompanions.firstOrNull()
                            Row(modifier = Modifier.fillMaxSize()) {
                                ChatsListScreen(
                                    uiState = uiState,
                                    selectedCompanionId = activeCompanion?.id,
                                    onOpenChat = { companion -> splitChatCompanionId = companion.id },
                                    modifier = Modifier
                                        .width(340.dp)
                                        .fillMaxHeight()
                                )
                                VerticalDivider(
                                    thickness = 1.dp,
                                    color = colorScheme.outlineVariant.copy(alpha = 0.7f)
                                )
                                if (activeCompanion != null) {
                                    ChatDetailPane(
                                        companion = activeCompanion,
                                        messages = uiState.chatsByCompanionId[activeCompanion.id].orEmpty(),
                                        showBackButton = false,
                                        applyFullScreenInsets = false,
                                        onBack = {},
                                        onStartCall = { onCallCompanion(activeCompanion) },
                                        onSendMessage = { text -> onSendChatMessage(activeCompanion, text) },
                                        modifier = Modifier
                                            .weight(1f)
                                            .fillMaxHeight()
                                    )
                                } else {
                                    Box(
                                        modifier = Modifier
                                            .weight(1f)
                                            .fillMaxHeight(),
                                        contentAlignment = Alignment.Center
                                    ) {
                                        Text(
                                            text = "Select a companion to start chatting",
                                            style = MaterialTheme.typography.bodyLarge,
                                            color = colorScheme.onSurfaceVariant
                                        )
                                    }
                                }
                            }
                        } else {
                            ChatsListScreen(
                                uiState = uiState,
                                onOpenChat = onOpenChat
                            )
                        }
                    }
                    else -> WalletProfileScreen(
                        uiState = uiState,
                        onOpenRecharge = onOpenRecharge,
                        onOpenHostPortal = onOpenHostPortal,
                        onRequestPayout = onRequestPayout,
                        onSignOut = onSignOut
                    )
                }
            }
        }
    }
}
