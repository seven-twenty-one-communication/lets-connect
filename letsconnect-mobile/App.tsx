import React, {useCallback, useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  acceptCall,
  clearAccessToken,
  discoverHosts,
  getAccessToken,
  getCategories,
  getIncomingCalls,
  getMe,
  getMyListenerProfile,
  getWalletBalance,
  initiateCall,
  rejectCall,
  type AuthSession,
  type CallHistoryItem,
  type CallToken,
  type Category,
  type DiscoverHost,
  type IncomingCall,
  type MeProfile,
} from './src/api/client';
import CallScreen, {type CallCloseOutcome} from './src/components/CallScreen';
import IncomingCallModal from './src/components/IncomingCallModal';
import ListenerDetailModal from './src/components/ListenerDetailModal';
import ListenerPanel from './src/components/ListenerPanel';
import PostCallReviewModal from './src/components/PostCallReviewModal';
import SafetyModal from './src/components/SafetyModal';
import WalletModal from './src/components/WalletModal';
import AuthScreen from './src/screens/AuthScreen';
import DiscoverScreen from './src/screens/DiscoverScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import ProfileSetupScreen from './src/screens/ProfileSetupScreen';
import {Colors} from './src/theme/colors';

type AppTab = 'DISCOVER' | 'HISTORY' | 'LISTENER' | 'PROFILE';

export default function App(): React.JSX.Element {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [profile, setProfile] = useState<MeProfile | null>(null);
  const [needsProfileSetup, setNeedsProfileSetup] = useState(false);

  const [categories, setCategories] = useState<Category[]>([]);
  const [hosts, setHosts] = useState<DiscoverHost[]>([]);
  const [coinBalance, setCoinBalance] = useState(0);
  const [selectedTopicSlug, setSelectedTopicSlug] = useState('all');
  const [selectedLanguage, setSelectedLanguage] = useState('All');

  const [activeTab, setActiveTab] = useState<AppTab>('DISCOVER');
  const [isRestoring, setIsRestoring] = useState(true);
  const [isDiscoverLoading, setIsDiscoverLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isStartingCall, setIsStartingCall] = useState(false);

  // Overlays & Modals
  const [detailHost, setDetailHost] = useState<DiscoverHost | null>(null);
  const [safetyTarget, setSafetyTarget] = useState<{
    userId: string;
    nickname: string;
  } | null>(null);
  const [walletVisible, setWalletVisible] = useState(false);
  const [activeCall, setActiveCall] = useState<{
    call: CallToken;
    host: DiscoverHost;
    isCaller: boolean;
  } | null>(null);
  const [incomingCall, setIncomingCall] = useState<IncomingCall | null>(null);
  const [isHandlingIncoming, setIsHandlingIncoming] = useState(false);
  const [reviewTarget, setReviewTarget] = useState<{
    callSessionId: string;
    peerNickname: string;
  } | null>(null);

  const refreshWallet = useCallback(async () => {
    try {
      const wallet = await getWalletBalance();
      setCoinBalance(wallet.coinBalance);
    } catch {
      // Ignore transient wallet refresh error
    }
  }, []);

  const loadDiscovery = useCallback(
    async (topicSlug: string, lang: string) => {
      try {
        const langParam = lang === 'All' ? undefined : lang;
        const list = await discoverHosts(topicSlug, langParam);
        setHosts(list);
      } catch {
        // Keep current list on transient error
      }
    },
    [],
  );

  const bootstrapAuthenticatedUser = useCallback(async () => {
    const [me, cats, wallet, list] = await Promise.all([
      getMe(),
      getCategories().catch(() => []),
      getWalletBalance().catch(() => ({userId: '', coinBalance: 0})),
      discoverHosts('all').catch(() => []),
    ]);
    setProfile(me);
    setCategories(cats);
    setCoinBalance(wallet.coinBalance);
    setHosts(list);
    setIsAuthenticated(true);
    if (!me.nickname || me.nickname.startsWith('User')) {
      setNeedsProfileSetup(true);
    }
  }, []);

  // Restore session on launch
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const token = await getAccessToken();
        if (token) {
          await bootstrapAuthenticatedUser();
        }
      } catch {
        await clearAccessToken();
      } finally {
        if (!cancelled) {
          setIsRestoring(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [bootstrapAuthenticatedUser]);

  // Reload discovery when filters change
  useEffect(() => {
    if (!isAuthenticated || needsProfileSetup) return;
    setIsDiscoverLoading(true);
    loadDiscovery(selectedTopicSlug, selectedLanguage).finally(() =>
      setIsDiscoverLoading(false),
    );
  }, [isAuthenticated, needsProfileSetup, selectedTopicSlug, selectedLanguage, loadDiscovery]);

  // Global listener incoming call polling when authenticated and not in an active call
  useEffect(() => {
    if (!isAuthenticated || needsProfileSetup || activeCall) return;
    let cancelled = false;
    const pollIncoming = async () => {
      try {
        const lp = await getMyListenerProfile().catch(() => null);
        if (cancelled || !lp || !lp.isOnline) {
          if (!cancelled) setIncomingCall(null);
          return;
        }
        const incoming = await getIncomingCalls().catch(() => []);
        if (!cancelled) {
          setIncomingCall(incoming.length > 0 ? incoming[0] : null);
        }
      } catch {
        // Ignore transient poll errors
      }
    };
    const interval = setInterval(() => {
      void pollIncoming();
    }, 4000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [isAuthenticated, needsProfileSetup, activeCall]);

  const handleAuthenticated = async (_authSession: AuthSession) => {
    setIsRestoring(true);
    try {
      await bootstrapAuthenticatedUser();
    } catch (err) {
      Alert.alert(
        'Session Error',
        err instanceof Error ? err.message : 'Unable to load your profile.',
      );
    } finally {
      setIsRestoring(false);
    }
  };

  const handleRefreshDiscover = async () => {
    setIsRefreshing(true);
    await Promise.all([
      loadDiscovery(selectedTopicSlug, selectedLanguage),
      refreshWallet(),
    ]);
    setIsRefreshing(false);
  };

  const handleConfirmCall = async (host: DiscoverHost) => {
    if (!profile || isStartingCall) return;
    setIsStartingCall(true);
    try {
      const catId = host.categories?.[0]?.id;
      const callToken = await initiateCall(profile.userId, host.userId, catId);
      setDetailHost(null);
      setActiveCall({call: callToken, host, isCaller: true});
    } catch (err) {
      Alert.alert(
        'Cannot Start Call',
        err instanceof Error
          ? err.message
          : 'Listener may be busy or offline. Please try another listener.',
      );
      void loadDiscovery(selectedTopicSlug, selectedLanguage);
    } finally {
      setIsStartingCall(false);
    }
  };

  const handleAcceptIncoming = async (call: IncomingCall) => {
    setIsHandlingIncoming(true);
    try {
      const token = await acceptCall(call.callSessionId);
      setIncomingCall(null);
      setActiveCall({
        call: token,
        isCaller: false,
        host: {
          userId: '',
          nickname: call.callerNickname,
          avatarUrl: call.callerAvatarUrl,
          languages: [],
          bio: '',
          pricePerMinuteCoins: call.ratePerMinuteCoins,
          isOnline: true,
          isOnCall: true,
          ratingAvg: 5.0,
          categories: [],
        },
      });
    } catch (err) {
      Alert.alert(
        'Missed Call',
        err instanceof Error ? err.message : 'Call is no longer available.',
      );
      setIncomingCall(null);
    } finally {
      setIsHandlingIncoming(false);
    }
  };

  const handleRejectIncoming = async (call: IncomingCall) => {
    setIsHandlingIncoming(true);
    try {
      await rejectCall(call.callSessionId);
    } catch {
      // Ignore
    } finally {
      setIncomingCall(null);
      setIsHandlingIncoming(false);
    }
  };

  const handleCallClosed = (outcome?: CallCloseOutcome) => {
    const prevCall = activeCall;
    setActiveCall(null);
    void refreshWallet();
    void loadDiscovery(selectedTopicSlug, selectedLanguage);
    if (
      outcome?.wasConnected &&
      prevCall?.isCaller &&
      outcome.callSessionId
    ) {
      setReviewTarget({
        callSessionId: outcome.callSessionId,
        peerNickname: prevCall.host.nickname,
      });
    }
  };

  const handleLogout = async () => {
    await clearAccessToken();
    setIsAuthenticated(false);
    setProfile(null);
    setNeedsProfileSetup(false);
    setActiveTab('DISCOVER');
  };

  if (isRestoring) {
    return (
      <SafeAreaView style={styles.splashContainer}>
        <StatusBar barStyle="light-content" backgroundColor={Colors.background} />
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.splashText}>Loading Connecto…</Text>
      </SafeAreaView>
    );
  }

  if (!isAuthenticated || !profile) {
    return <AuthScreen onAuthenticated={handleAuthenticated} />;
  }

  if (needsProfileSetup) {
    return (
      <ProfileSetupScreen
        profile={profile}
        onComplete={updated => {
          setProfile(updated);
          setNeedsProfileSetup(false);
        }}
      />
    );
  }

  if (activeCall) {
    return (
      <>
        <CallScreen
          call={activeCall.call}
          host={activeCall.host}
          isCaller={activeCall.isCaller}
          onOpenSafety={
            activeCall.host.userId
              ? () =>
                  setSafetyTarget({
                    userId: activeCall.host.userId,
                    nickname: activeCall.host.nickname,
                  })
              : undefined
          }
          onClose={handleCallClosed}
        />
        {safetyTarget && (
          <SafetyModal
            visible
            currentUserId={profile.userId}
            targetUserId={safetyTarget.userId}
            targetNickname={safetyTarget.nickname}
            onBlocked={() => {
              setSafetyTarget(null);
              handleCallClosed();
            }}
            onClose={() => setSafetyTarget(null)}
          />
        )}
      </>
    );
  }

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.background} />

      <View style={styles.body}>
        {activeTab === 'DISCOVER' && (
          <DiscoverScreen
            coinBalance={coinBalance}
            categories={categories}
            hosts={hosts}
            selectedTopicSlug={selectedTopicSlug}
            selectedLanguage={selectedLanguage}
            isLoading={isDiscoverLoading}
            isRefreshing={isRefreshing}
            onSelectTopic={setSelectedTopicSlug}
            onSelectLanguage={setSelectedLanguage}
            onRefresh={handleRefreshDiscover}
            onOpenWallet={() => setWalletVisible(true)}
            onSelectHost={setDetailHost}
            onOpenSafety={host =>
              setSafetyTarget({userId: host.userId, nickname: host.nickname})
            }
          />
        )}

        {activeTab === 'HISTORY' && (
          <HistoryScreen
            onRateCall={(item: CallHistoryItem) =>
              setReviewTarget({
                callSessionId: item.callSessionId,
                peerNickname: item.peerNickname,
              })
            }
          />
        )}

        {activeTab === 'LISTENER' && (
          <ListenerPanel userId={profile.userId} onBalanceRefresh={refreshWallet} />
        )}

        {activeTab === 'PROFILE' && (
          <ProfileScreen
            profile={profile}
            coinBalance={coinBalance}
            onProfileUpdated={setProfile}
            onOpenWallet={() => setWalletVisible(true)}
            onLogout={handleLogout}
          />
        )}
      </View>

      {/* Bottom Tab Navigation */}
      <View style={styles.tabBar}>
        {(
          [
            {id: 'DISCOVER', label: 'Discover'},
            {id: 'HISTORY', label: 'History'},
            {id: 'LISTENER', label: 'Host / Earn'},
            {id: 'PROFILE', label: 'Profile'},
          ] as Array<{id: AppTab; label: string}>
        ).map(tab => {
          const active = activeTab === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              onPress={() => setActiveTab(tab.id)}
              style={styles.tabItem}>
              <Text style={[styles.tabText, active && styles.tabTextActive]}>
                {tab.label}
              </Text>
              {active && <View style={styles.tabIndicator} />}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Global Overlays */}
      <ListenerDetailModal
        host={detailHost}
        coinBalance={coinBalance}
        isStartingCall={isStartingCall}
        onClose={() => setDetailHost(null)}
        onConfirmCall={handleConfirmCall}
        onRecharge={() => {
          setDetailHost(null);
          setWalletVisible(true);
        }}
      />

      <WalletModal
        visible={walletVisible}
        userId={profile.userId}
        coinBalance={coinBalance}
        onBalanceUpdated={setCoinBalance}
        onClose={() => setWalletVisible(false)}
      />

      <IncomingCallModal
        call={incomingCall}
        isBusy={isHandlingIncoming}
        onAccept={handleAcceptIncoming}
        onReject={handleRejectIncoming}
      />

      <PostCallReviewModal
        callSessionId={reviewTarget?.callSessionId || null}
        peerNickname={reviewTarget?.peerNickname || 'Listener'}
        onClose={() => setReviewTarget(null)}
      />

      {safetyTarget && (
        <SafetyModal
          visible
          currentUserId={profile.userId}
          targetUserId={safetyTarget.userId}
          targetNickname={safetyTarget.nickname}
          onBlocked={blockedId => {
            setHosts(prev => prev.filter(h => h.userId !== blockedId));
            setSafetyTarget(null);
          }}
          onClose={() => setSafetyTarget(null)}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  splashContainer: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  splashText: {
    color: Colors.textSecondary,
    fontSize: 14,
  },
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  body: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingBottom: 6,
    paddingTop: 10,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  tabTextActive: {
    color: Colors.primaryLight,
    fontWeight: '800',
  },
  tabIndicator: {
    width: 22,
    height: 3,
    borderRadius: 2,
    backgroundColor: Colors.primary,
    marginTop: 5,
  },
});
