import React, {useEffect, useState} from 'react';
import {
  ActivityIndicator,
  FlatList,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {StackNavigationProp} from '@react-navigation/stack';
import type {RouteProp} from '@react-navigation/native';
import type {RootStackParamList} from '../../App';
import {Avatar, CircleButton, Header, Pill, PrimaryButton} from '../components/CallInPrimitives';
import {
  sendOtp,
  verifyOtp,
  getCategories,
  discoverHosts,
  getMe,
  updateProfile,
  getCoinPackages,
  getCallHistory,
  getWalletBalance,
  getListenerProfile,
  applyAsHost,
  getListenerMe,
  updateListenerOnlineStatus,
  getMyPayouts,
  requestPayout,
  getBlockedUsers,
  getSettings,
  updateSettings,
  getConversations,
  markChatRead,
  PrivacySettings,
  Conversation,
  initiateCall,
  acceptCall,
  rejectCall,
  endCall,
  getCallStatus,
  confirmCallAudio,
  getIncomingCalls,
  createPaymentOrder,
  verifyPaymentOrder,
  startRandomMatch,
  getRandomMatchStatus,
  cancelRandomMatch,
  blockUser,
  reportUser,
  unblockUser,
  deleteMyAccount,
  clearAccessToken,
  type BlockedUser,
  type ChatMessage,
  getChatMessages,
  sendChatMessage,
  getVoiceRooms,
  joinVoiceRoom,
  leaveVoiceRoom,
  getVoiceRoomParticipants,
  type VoiceRoomParticipant,
  type Category,
  type CallToken,
  type DiscoverHost,
  type IncomingCall,
  type MeProfile,
  type CoinPackage,
  type CallHistoryItem,
  type WalletBalance,
} from '../api/client';
import {startAudioCallSession, type AudioEngineSession} from '../services/audioEngine';
import {Colors} from '../theme/colors';
import LinearGradient from 'react-native-linear-gradient';
import {withFonts} from '../theme/typography';
import {Icon, IconName} from '../components/Icon';
import {usePrivacy} from '../privacy/PrivacyContext';
import {describeTargetError, resolveTarget} from '../utils/identity';
import {useResponsive} from '../theme/responsive';

type Nav = StackNavigationProp<RootStackParamList>;
type ScreenProps = {navigation: Nav};
type TargetScreenProps<T extends keyof RootStackParamList> = {navigation: Nav; route: RouteProp<RootStackParamList, T>};

const previewRoutes: Array<{route: keyof RootStackParamList; title: string; group: string}> = [
  {route: 'Login', title: 'Login', group: 'Account'},
  {route: 'Explore', title: 'Explore Home', group: 'Discover'},
  {route: 'PersonProfile', title: 'Person Profile', group: 'Discover'},
  {route: 'RandomMatch', title: 'Random Voice Matching', group: 'Calls'},
  {route: 'OutgoingCall', title: 'Outgoing Call', group: 'Calls'},
  {route: 'IncomingCall', title: 'Incoming Call', group: 'Calls'},
  {route: 'ActiveCall', title: 'Active Voice Call', group: 'Calls'},
  {route: 'RecentCalls', title: 'Recent Calls', group: 'Calls'},
  {route: 'Chats', title: 'Chats', group: 'Messages'},
  {route: 'Chat', title: 'Chat Conversation', group: 'Messages'},
  {route: 'Wallet', title: 'Wallet Recharge', group: 'Wallet'},
  {route: 'VoiceRooms', title: 'Voice Rooms', group: 'Rooms'},
  {route: 'LiveRoom', title: 'Live Voice Room', group: 'Rooms'},
  {route: 'UserProfile', title: 'My Profile', group: 'Profile & Host'},
  {route: 'EditProfile', title: 'Edit Profile', group: 'Profile & Host'},
  {route: 'Settings', title: 'Settings & Safety', group: 'Profile & Host'},
  {route: 'BecomeHost', title: 'Become a Host', group: 'Profile & Host'},
  {route: 'HostDashboard', title: 'Host Dashboard', group: 'Profile & Host'},
  {route: 'HostEarnings', title: 'Host Earnings', group: 'Profile & Host'},
  {route: 'HostWithdrawal', title: 'Host Withdrawal', group: 'Profile & Host'},
];

function openPreviewRoute(navigation: Nav, route: keyof RootStackParamList) {
  // Routes that need a person ID open without one so the graceful missing-ID state is shown.
  if (route === 'PersonProfile' || route === 'OutgoingCall' || route === 'Chat') {
    navigation.navigate(route, {userId: ''});
  } else {
    navigation.navigate(route);
  }
}

function Screen({children, scroll = true}: {children: React.ReactNode; scroll?: boolean}) {
  const {contentWidth, pagePadding} = useResponsive();
  if (!scroll) {
    return (
      <View style={styles.screen}>
        <View style={[styles.screenInner, {maxWidth: contentWidth, paddingHorizontal: pagePadding}]}>
          <View style={{flex: 1}}>{children}</View>
        </View>
      </View>
    );
  }
  return (
    <View style={styles.screen}>
      <View style={[styles.screenInner, {maxWidth: contentWidth, paddingHorizontal: pagePadding}]}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{paddingBottom: 16}}>
          {children}
        </ScrollView>
      </View>
    </View>
  );
}

function BottomNav({navigation, active}: {navigation: Nav; active: 'Explore' | 'Chats' | 'Rooms' | 'Profile'}) {
  const {contentWidth} = useResponsive();
  const items: Array<{key: 'Explore' | 'Chats' | 'Rooms' | 'Profile'; label: string; symbol: IconName}> = [
    {key: 'Explore', label: 'Explore', symbol: 'explore'},
    {key: 'Rooms', label: 'Rooms', symbol: 'groups'},
    {key: 'Chats', label: 'Chats', symbol: 'chat-bubble-outline'},
    {key: 'Profile', label: 'Profile', symbol: 'person'},
  ];
  return (
    <View style={[styles.bottomNav, {maxWidth: contentWidth, width: '100%', alignSelf: 'center'}]}>
      {items.map(item => {
        const selected = item.key === active;
        const route: 'Explore' | 'Chats' | 'VoiceRooms' | 'UserProfile' = item.key === 'Explore' ? 'Explore' : item.key === 'Chats' ? 'Chats' : item.key === 'Rooms' ? 'VoiceRooms' : 'UserProfile';
        return (
          <TouchableOpacity
            key={item.key}
            accessibilityRole="tab"
            accessibilityState={{selected}}
            onPress={() => navigation.navigate(route)}
            style={styles.bottomNavItem}>
            <View style={[styles.bottomNavIcon, selected && styles.bottomNavIconActive]}>
              <Icon name={item.symbol} size={24} color={selected ? Colors.secondary : Colors.textSecondary} />
            </View>
            <Text style={[styles.bottomNavText, selected && styles.bottomNavTextActive]}>{item.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export function PreviewGalleryScreen({navigation}: ScreenProps) {
  const {contentWidth, pagePadding} = useResponsive();
  const groups = [...new Set(previewRoutes.map(item => item.group))];
  return (
    <View style={styles.screen}>
      <View style={[styles.galleryContent, {maxWidth: contentWidth, paddingHorizontal: pagePadding}]}>
        <Text style={styles.galleryEyebrow}>CALLIN • UI PREVIEW</Text>
        <Text style={styles.galleryTitle}>Screen gallery</Text>
        <Text style={styles.gallerySubtitle}>Mock UI only. Select a Stitch screen to preview it directly.</Text>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.galleryList}>
          {groups.map(group => (
            <View key={group}>
              <Text style={styles.galleryGroup}>{group}</Text>
              {previewRoutes.filter(item => item.group === group).map(item => (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={`Preview ${item.title}`}
                  key={item.route}
                  onPress={() => openPreviewRoute(navigation, item.route)}
                  style={styles.galleryRow}>
                  <Text style={styles.galleryRowTitle}>{item.title}</Text>
                  <Icon name="chevron-right" size={22} color={Colors.textSecondary} />
                </TouchableOpacity>
              ))}
            </View>
          ))}
        </ScrollView>
      </View>
    </View>
  );
}

export function LoginScreen({navigation}: ScreenProps) {
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [sent, setSent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const valid = /^[6-9]\d{9}$/.test(phone);

  const handleSendOtp = async () => {
    if (!valid || isSubmitting) return;
    setIsSubmitting(true);
    setError(null);
    try {
      await sendOtp(`+91${phone}`);
      setOtp('');
      setSent(true);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to send an OTP. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (otp.length !== 6 || isSubmitting) return;
    setIsSubmitting(true);
    setError(null);
    try {
      await verifyOtp(`+91${phone}`, otp);
      navigation.replace('Explore');
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to verify the OTP. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen scroll>
        <View style={styles.loginTop}>
          <View style={styles.brandMark}><Text style={styles.brandMarkText}>~</Text></View>
          <View style={styles.livePill}><View style={styles.liveDot} /><Text style={styles.livePillText}>128 friends talking right now</Text></View>
          <Text style={styles.brandTitle}>CallIn</Text>
          <Text style={styles.brandSubtitle}>Voice-first friendships without showing your face. Talk freely, 24/7.</Text>
        </View>
        <View style={styles.loginCard}>
          <Text style={styles.cardTitle}>{sent ? 'Enter 6-digit OTP' : 'Sign in with phone'}</Text>
          <Text style={styles.cardSubtitle}>{sent ? `Code sent to +91 ${phone}` : 'We use your number only for verification.'}</Text>
          {error && <Text accessibilityRole="alert" style={styles.authError}>{error}</Text>}
          {!sent ? (
            <>
              <Text style={styles.inputLabel}>Mobile number</Text>
              <View style={styles.phoneRow}>
                <View style={styles.countryCode}><Text style={styles.countryCodeText}>+91</Text></View>
                <TextInput
                  value={phone}
                  onChangeText={text => setPhone(text.replace(/\D/g, '').slice(0, 10))}
                  placeholder="98765 43210"
                  placeholderTextColor={Colors.textMuted}
                  keyboardType="phone-pad"
                  style={styles.phoneInput}
                  accessibilityLabel="Indian mobile number"
                />
              </View>
              <PrimaryButton
                label={isSubmitting ? 'Sending…' : 'Send OTP'}
                gradient
                disabled={!valid || isSubmitting}
                onPress={handleSendOtp}
              />
            </>
          ) : (
            <>
              <View style={styles.otpRow}>
                {[0, 1, 2, 3, 4, 5].map(index => (
                  <TextInput
                    key={index}
                    value={otp[index] || ''}
                    onChangeText={text => {
                      const digits = text.replace(/\D/g, '').slice(-1);
                      const next = otp.split('');
                      next[index] = digits;
                      setOtp(next.join('').slice(0, 6));
                    }}
                    keyboardType="number-pad"
                    maxLength={1}
                    style={styles.otpInput}
                    accessibilityLabel={`OTP digit ${index + 1}`}
                  />
                ))}
              </View>
              <PrimaryButton
                label={isSubmitting ? 'Verifying…' : 'Verify & Enter'}
                gradient
                disabled={otp.length !== 6 || isSubmitting}
                onPress={handleVerifyOtp}
              />
              <TouchableOpacity onPress={() => setSent(false)} style={styles.textLinkButton}>
                <Text style={styles.textLink}>Change number</Text>
              </TouchableOpacity>
            </>
          )}
          <View style={styles.privacyNote}><Icon name="verified-user" size={18} color={Colors.success} /><Text style={styles.privacyText}>Your number is never shared. You connect using an avatar.</Text></View>
          <View style={styles.divider}><View style={styles.dividerLine} /><Text style={styles.dividerText}>or</Text><View style={styles.dividerLine} /></View>
          <TouchableOpacity style={styles.googleButton}><Text style={styles.googleIcon}>G</Text><Text style={styles.googleText}>Continue with Google</Text></TouchableOpacity>
        </View>
        <Text style={styles.footerTrust}>18+ verified community • 24/7 safety moderation</Text>
        <Text style={styles.footerTerms}>By continuing, you agree to our Terms & Privacy Policy</Text>
      </Screen>
    </KeyboardAvoidingView>
  );
}

export function ExploreScreen({navigation}: ScreenProps) {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [categories, setCategories] = useState<Category[]>([]);
  const [hosts, setHosts] = useState<DiscoverHost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [wallet, setWallet] = useState<WalletBalance | null>(null);
  const {columns, isTablet, contentWidth, pagePadding} = useResponsive();

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);
        const [catsResp, hostsResp, walletResp] = await Promise.all([
          getCategories(),
          discoverHosts(),
          getWalletBalance().catch(() => null),
        ]);
        setCategories(catsResp);
        setHosts(hostsResp);
        if (walletResp) setWallet(walletResp);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load discover data');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <View style={[styles.screen, {justifyContent: 'center', alignItems: 'center'}]}>
        <ActivityIndicator color={Colors.primary} size="large" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.screen, {justifyContent: 'center', alignItems: 'center', padding: 24}]}>
        <Text style={{color: Colors.textPrimary, fontSize: 16, fontWeight: '600'}}>Couldn't load</Text>
        <Text style={{color: Colors.textSecondary, marginTop: 8, textAlign: 'center'}}>{error}</Text>
      </View>
    );
  }

  const categoryLabels = ['All', ...categories.map(c => c.name)];
  const filteredHosts = selectedCategory === 'All' 
    ? hosts 
    : hosts.filter(h => h.categories.some(c => c.name === selectedCategory));

  return (
    <View style={styles.screen}>
      <View style={[styles.exploreHeader, {maxWidth: contentWidth, width: '100%', alignSelf: 'center'}]}>
        <View style={styles.headerBrand}>
          <View style={styles.brandMarkSmall}><Text style={styles.brandMarkSmallText}>~</Text></View>
          <View><Text style={styles.headerGreeting}>Good evening!</Text><Text style={styles.headerTitle}>CallIn</Text></View>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={() => navigation.navigate('Settings')} style={styles.headerIcon}><Icon name="shield" size={20} color={Colors.secondary} /></TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.navigate('UserProfile')}><Avatar uri={''} size={38} /></TouchableOpacity>
        </View>
      </View>
      <TouchableOpacity onPress={() => navigation.navigate('Wallet')} style={[styles.walletBar, {maxWidth: contentWidth - pagePadding * 2, width: '100%', alignSelf: 'center'}]}>
        <View style={styles.walletLeft}><Text style={styles.walletSymbol}>₹</Text><Text style={styles.walletLabel}>Wallet</Text><Text style={styles.walletAmount}>₹{wallet?.coinBalance?.toLocaleString() || '0'}</Text></View>
        <View style={styles.rechargeButton}><Text style={styles.rechargeText}>+ Recharge</Text></View>
      </TouchableOpacity>
      <Screen scroll>
        <View style={styles.matchHero}>
          <LinearGradient
            pointerEvents="none"
            colors={[Colors.primary, Colors.tertiary, Colors.secondaryContainer]}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}
            style={styles.heroGradient}
          />
          <View style={styles.heroContent}>
            <View style={styles.heroTop}>
              <View style={styles.demoPill}><View style={styles.liveDot} /><Text style={styles.demoText}>Demo • {hosts.filter(h => h.isOnline).length} online</Text></View>
              <Text style={styles.waveText}>▂▅▂▆▃</Text>
            </View>
            <Text style={styles.heroTitle}>Meet Someone New</Text>
            <Text style={styles.heroSubtitle}>Discover and connect with new people through real-time voice conversations.</Text>
            <PrimaryButton label="Random Voice Match" onPress={() => navigation.navigate('RandomMatch')} style={styles.heroButton} />
            <Text style={styles.heroNote}>Paid calls show per-minute pricing and require your confirmation before connecting.</Text>
          </View>
        </View>
        <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>People Online</Text><Text style={styles.sectionMeta}>{hosts.filter(h => h.isOnline).length} now</Text></View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.onlineRow}>
          {hosts.filter(h => h.isOnline).slice(0, 8).map(host => (
            <TouchableOpacity key={host.userId} onPress={() => navigation.navigate('PersonProfile', {userId: host.userId, nickname: host.nickname})} style={styles.onlinePerson}>
              <Avatar uri={host.avatarUrl} nickname={host.nickname} size={58} online />
              <Text style={styles.onlineName}>{host.nickname.split(' ')[0]}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryRow}>
          {categoryLabels.map(category => {
            const active = selectedCategory === category;
            return (
              <TouchableOpacity
                key={category}
                accessibilityRole="button"
                accessibilityState={{selected: active}}
                onPress={() => setSelectedCategory(category)}
                style={[styles.categoryChip, active && styles.categoryChipActive]}>
                <Text style={[styles.categoryText, active && styles.categoryTextActive]}>{category}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
        <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>People You Can Connect With</Text></View>
        {filteredHosts.length === 0 ? (
          <View style={{alignItems: 'center', paddingVertical: 40}}>
            <Text style={{color: Colors.textSecondary}}>No hosts available in this category</Text>
          </View>
        ) : (
          <View style={[styles.personGrid, {flexDirection: isTablet ? 'row' : 'column'}]}>
            {filteredHosts.map(host => (
              <View key={host.userId} style={[styles.personCard, isTablet ? {width: `${100 / columns - 2}%`} : undefined]}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={`View ${host.nickname}'s profile`}
                  onPress={() => navigation.navigate('PersonProfile', {userId: host.userId, nickname: host.nickname})}
                  style={styles.personCardTop}>
                  <Avatar uri={host.avatarUrl} nickname={host.nickname} size={56} online={host.isOnline} />
                  <View style={styles.personInfo}>
                    <Text numberOfLines={1} style={styles.personName}>{host.nickname}</Text>
                    <Text numberOfLines={1} style={styles.personMeta}>{host.languages.join(' • ')}</Text>
                    <View style={styles.ratingRow}>
                      <Icon name="star" size={14} color={Colors.accent} />
                      <Text style={styles.ratingValue}>{host.ratingAvg.toFixed(1)}</Text>
                    </View>
                  </View>
                  <Text style={[styles.ratePill, host.pricePerMinuteCoins === 0 && styles.freePill]}>
                    {host.pricePerMinuteCoins === 0 ? 'Free' : `₹${host.pricePerMinuteCoins}/min`}
                  </Text>
                </TouchableOpacity>
                <Text style={styles.personBio}>{host.bio}</Text>
                <View style={styles.personCardBottom}>
                  <View style={styles.personTags}>
                    {host.categories.slice(0, 2).map(category => (
                      <Text key={category.id} style={styles.personTag}>{category.name}</Text>
                    ))}
                  </View>
                  <TouchableOpacity
                    accessibilityRole="button"
                    onPress={() => navigation.navigate('PersonProfile', {userId: host.userId, nickname: host.nickname})}
                    style={styles.personCallButton}>
                    <Icon name="call" size={18} color={Colors.onPrimary} /><Text style={styles.personCallText}> Call</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}
      </Screen>
      <BottomNav navigation={navigation} active="Explore" />
    </View>
  );
}

export function WalletRechargeScreen({navigation}: ScreenProps) {
  const [packages, setPackages] = useState<CoinPackage[]>([]);
  const [selectedPackage, setSelectedPackage] = useState<CoinPackage | null>(null);
  const [balance, setBalance] = useState(0);
  const [method, setMethod] = useState('UPI');
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchPackages = async () => {
      try {
        setLoading(true);
        const [pkgs, wallet] = await Promise.all([
          getCoinPackages(),
          getWalletBalance().catch(() => ({userId: '', coinBalance: 0})),
        ]);
        setPackages(pkgs);
        setBalance(wallet.coinBalance);
        if (pkgs.length > 0) setSelectedPackage(pkgs[0]);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load packages');
      } finally {
        setLoading(false);
      }
    };
    fetchPackages();
  }, []);

  const handleCheckout = async () => {
    if (!selectedPackage || paying) return;
    setPaying(true);
    setError(null);
    try {
      const order = await createPaymentOrder(
        selectedPackage.id,
        `mob_${selectedPackage.id}_${Date.now()}`,
      );
      await verifyPaymentOrder({
        orderId: order.orderId,
        paymentId: `pay_mock_${Date.now()}`,
        signature: 'mock_signature',
      });
      const updated = await getWalletBalance().catch(() => null);
      if (updated) setBalance(updated.coinBalance);
      Alert.alert(
        'Coins Added',
        `Credited ${selectedPackage.coinAmount + selectedPackage.bonusCoins} coins via ${method}.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment could not be completed');
    } finally {
      setPaying(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.screen, {justifyContent: 'center', alignItems: 'center'}]}>
        <ActivityIndicator color={Colors.primary} size="large" />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Header title="Wallet & Recharge" onBack={() => navigation.goBack()} />
      <Screen>
        <View style={styles.balanceCard}><Text style={styles.balanceLabel}>Available Balance</Text><Text style={styles.balanceAmount}>₹{balance.toLocaleString('en-IN')}</Text></View>
        {error && <Text style={{color: Colors.error, marginBottom: 12}}>{error}</Text>}
        <Text style={styles.sectionTitleBlock}>Choose Package</Text>
        <View style={styles.rechargeGrid}>
          {packages.map(pkg => (
            <TouchableOpacity key={pkg.id} onPress={() => setSelectedPackage(pkg)} style={[styles.rechargePackage, selectedPackage?.id === pkg.id && styles.rechargePackageActive]}>
              <Text style={[styles.rechargePackageText, selectedPackage?.id === pkg.id && styles.rechargePackageTextActive]}>₹{pkg.priceInInr.toLocaleString('en-IN')}</Text>
              <Text style={{fontSize: 10, color: 'rgba(255, 255, 255, 0.7)'}}>{pkg.coinAmount} coins</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={styles.sectionTitleBlock}>Payment Method</Text>
        {['UPI', 'Credit / Debit Card', 'Net Banking'].map(item => (
          <TouchableOpacity key={item} onPress={() => setMethod(item)} style={[styles.methodCard, method === item && styles.methodCardActive]}>
            <View style={styles.radioOuter}>{method === item && <View style={styles.radioInner} />}</View>
            <View><Text style={styles.methodTitle}>{item}</Text><Text style={styles.methodSubtitle}>{item === 'UPI' ? 'Pay via any UPI app' : item === 'Credit / Debit Card' ? 'Visa, Mastercard, RuPay' : 'All major Indian banks'}</Text></View>
          </TouchableOpacity>
        ))}
        <PrimaryButton
          label={paying ? 'Processing...' : selectedPackage ? `Proceed to Pay ₹${selectedPackage.priceInInr.toLocaleString('en-IN')}` : 'Select a package'}
          disabled={!selectedPackage || paying}
          onPress={handleCheckout}
        />
      </Screen>
    </View>
  );
}

export function ChatsScreen({navigation}: ScreenProps) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = () =>
      getConversations()
        .then(list => {
          if (active) {
            setConversations(list);
            setError(null);
          }
        })
        .catch(err => active && setError(err instanceof Error ? err.message : 'Failed to load chats'))
        .finally(() => active && setLoading(false));
    load();
    const unsubscribe = navigation.addListener('focus', load);
    return () => {
      active = false;
      unsubscribe();
    };
  }, [navigation]);

  return (
    <View style={styles.screen}>
      <Header title="Chats" />
      <Screen>
        {loading && <ActivityIndicator color={Colors.primary} size="large" />}
        {error && <Text accessibilityRole="alert" style={{color: Colors.error}}>{error}</Text>}
        {!loading && !error && conversations.length === 0 && (
          <Text style={[styles.settingsDetailText, {textAlign: 'center', marginTop: 32}]}>
            No conversations yet. Open a profile from Explore and tap Message to start one.
          </Text>
        )}
        {conversations.map(chat => (
          <TouchableOpacity
            key={chat.peerUserId}
            accessibilityRole="button"
            accessibilityLabel={`Open chat with ${chat.nickname}${chat.unreadCount ? `, ${chat.unreadCount} unread` : ''}`}
            onPress={() => navigation.navigate('Chat', {userId: chat.peerUserId, nickname: chat.nickname})}
            style={styles.chatRow}>
            <Avatar uri={chat.avatarUrl ?? undefined} nickname={chat.nickname} size={52} photoHidden={chat.photoHidden} />
            <View style={styles.chatInfo}>
              <View style={styles.chatNameRow}>
                <Text numberOfLines={1} style={[styles.chatName, {flex: 1}]}>{chat.nickname}</Text>
                <Text style={styles.chatTime}>{new Date(chat.lastMessageTime).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}</Text>
              </View>
              <View style={styles.chatPreviewRow}>
                <Text numberOfLines={1} style={styles.chatPreview}>{chat.lastMessage}</Text>
                {chat.unreadCount > 0 && (
                  <View style={[styles.unreadBadge, {position: 'relative', right: 0, bottom: 0, minWidth: 18, paddingHorizontal: 4}]}>
                    <Text style={styles.unreadText}>{chat.unreadCount > 99 ? '99+' : chat.unreadCount}</Text>
                  </View>
                )}
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </Screen>
      <BottomNav navigation={navigation} active="Chats" />
    </View>
  );
}

export function ChatConversationScreen({navigation, route}: TargetScreenProps<'Chat'>) {
  const [text, setText] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [meId, setMeId] = useState<string | null>(null);
  const [peerId, setPeerId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listRef = React.useRef<FlatList<ChatMessage>>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const me = await getMe().catch(() => null);
      const resolution = resolveTarget(route.params, me?.userId);
      if (!me || !resolution.ok) {
        if (active) {
          setError(resolution.ok ? 'You must be signed in to chat.' : describeTargetError(resolution.reason));
          setLoading(false);
        }
        return;
      }
      try {
        const history = await getChatMessages(me.userId, resolution.target.userId);
        if (active) {
          setMeId(me.userId);
          setPeerId(resolution.target.userId);
          setMessages(history);
          markChatRead(resolution.target.userId).catch(() => undefined);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load messages');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [route.params]);

  const handleSend = async () => {
    const body = text.trim();
    if (!body || sending || !meId || !peerId) {
      return;
    }
    setSending(true);
    try {
      const saved = await sendChatMessage(meId, peerId, body);
      setMessages(current => [...current, saved]);
      setText('');
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Message could not be sent');
    } finally {
      setSending(false);
    }
  };

  const canSend = !!meId && !!peerId && text.trim().length > 0 && !sending;

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Header title={route.params?.nickname ?? 'Chat'} onBack={() => navigation.goBack()} />
      {loading ? (
        <ActivityIndicator color={Colors.primary} size="large" style={{marginTop: 24}} />
      ) : (
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={item => item.id}
          style={{flex: 1, width: '100%', maxWidth: 720, alignSelf: 'center'}}
          contentContainerStyle={{padding: 16, flexGrow: 1}}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => listRef.current?.scrollToEnd({animated: false})}
          ListEmptyComponent={
            <Text style={[styles.chatDate, {marginTop: 24}]}>
              {peerId ? 'No messages yet. Say hello!' : ''}
            </Text>
          }
          renderItem={({item}) => {
            const mine = item.senderId === meId;
            return (
              <View style={[styles.messageBubble, mine ? styles.messageOutgoing : styles.messageIncoming]}>
                <Text style={styles.messageText}>{item.messageText}</Text>
                <Text style={styles.messageTime}>
                  {new Date(item.createdAt).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}
                </Text>
              </View>
            );
          }}
        />
      )}
      {error && <Text accessibilityRole="alert" style={{color: Colors.error, paddingHorizontal: 16}}>{error}</Text>}
      <View style={[styles.chatInputRow, {maxWidth: 720, width: '100%', alignSelf: 'center'}]}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Type a message"
          placeholderTextColor={Colors.textMuted}
          style={styles.chatInput}
          maxLength={2000}
          multiline={false}
          editable={!!peerId && !sending}
          accessibilityLabel="Message"
          returnKeyType="send"
          onSubmitEditing={handleSend}
        />
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Send message"
          accessibilityState={{disabled: !canSend}}
          disabled={!canSend}
          onPress={handleSend}
          style={[styles.sendButton, !canSend && {opacity: 0.5}]}>
          <Icon name="send" size={20} color={Colors.onPrimary} />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

export function PersonProfileScreen({navigation, route}: TargetScreenProps<'PersonProfile'>) {
  const [profile, setProfile] = useState<DiscoverHost | null>(null);
  const [wallet, setWallet] = useState<WalletBalance | null>(null);
  const [meId, setMeId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [acting, setActing] = useState(false);
  const targetUserId = route.params?.userId;

  useEffect(() => {
    let active = true;
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      setProfile(null);
      const me = await getMe().catch(() => null);
      if (!active) {
        return;
      }
      setMeId(me?.userId ?? null);
      const resolution = resolveTarget(route.params, me?.userId, {allowSelf: false});
      if (!resolution.ok) {
        setError(describeTargetError(resolution.reason));
        setLoading(false);
        return;
      }
      try {
        const [prof, wal] = await Promise.all([
          getListenerProfile(resolution.target.userId),
          getWalletBalance().catch(() => null),
        ]);
        if (active) {
          setProfile(prof);
          setWallet(wal);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load profile');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };
    fetchData();
    return () => {
      active = false;
    };
  }, [route.params, targetUserId]);

  const runSafetyAction = async (action: 'block' | 'report') => {
    if (!meId || !profile || acting) {
      return;
    }
    setActing(true);
    try {
      if (action === 'block') {
        await blockUser(meId, profile.userId);
        setNotice(`${profile.nickname} has been blocked`);
      } else {
        await reportUser(meId, profile.userId, 'Reported from profile');
        setNotice('Report submitted');
      }
      setError(null);
    } catch (err) {
      setNotice(null);
      setError(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setActing(false);
    }
  };

  const openActions = () => {
    if (!profile) {
      return;
    }
    Alert.alert(profile.nickname, undefined, [
      {text: 'Block', style: 'destructive', onPress: () => runSafetyAction('block')},
      {text: 'Report', onPress: () => runSafetyAction('report')},
      {text: 'Cancel', style: 'cancel'},
    ]);
  };

  if (loading) {
    return (
      <View style={[styles.screen, {justifyContent: 'center', alignItems: 'center'}]}>
        <ActivityIndicator color={Colors.primary} size="large" />
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={styles.screen}>
        <Header title="Profile" onBack={() => navigation.goBack()} />
        <Screen>
          <Text accessibilityRole="alert" style={{color: Colors.error, textAlign: 'center', marginTop: 24}}>
            {error ?? 'Profile not found'}
          </Text>
        </Screen>
      </View>
    );
  }

  const perMinute = profile.pricePerMinuteCoins;
  const minutesAvailable = wallet && perMinute > 0 ? Math.floor(wallet.coinBalance / perMinute) : null;
  const target = {userId: profile.userId, nickname: profile.nickname};

  return (
    <View style={styles.screen}>
      <Header
        title="Profile"
        onBack={() => navigation.goBack()}
        right={
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="More actions" onPress={openActions} hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}>
            <Text style={styles.headerIconText}>•••</Text>
          </TouchableOpacity>
        }
      />
      <Screen>
        {error && <Text accessibilityRole="alert" style={{color: Colors.error}}>{error}</Text>}
        {notice && <Text style={{color: Colors.success}}>{notice}</Text>}
        <View style={styles.personProfileHero}>
          <View style={styles.profileAvatarRing}>
            <Avatar uri={profile.avatarUrl} nickname={profile.nickname} size={112} online={profile.isOnline} photoHidden={profile.photoHidden} />
          </View>
          <Text style={styles.personProfileName}>{profile.nickname}</Text>
          <Text style={styles.personProfileMeta}>{profile.languages.join(' • ')}</Text>
        </View>
        <View style={styles.profileStats}>
          <View style={styles.profileStat}><Text style={styles.profileStatValue}>{profile.ratingAvg.toFixed(1)} ★</Text><Text style={styles.profileStatLabel}>Rating</Text></View>
          <View style={styles.profileStat}><Text style={styles.profileStatValue}>{profile.totalCallsCompleted ?? 0}</Text><Text style={styles.profileStatLabel}>Calls</Text></View>
          <View style={styles.profileStat}><Text style={styles.profileStatValue}>₹{perMinute}</Text><Text style={styles.profileStatLabel}>Per minute</Text></View>
        </View>
        <Text style={styles.sectionTitleBlock}>About</Text>
        <Text style={styles.aboutText}>{profile.bio || 'No bio available'}</Text>
        <Text style={styles.sectionTitleBlock}>Languages & Interests</Text>
        <View style={styles.chipWrap}>
          {profile.languages.map(lang => <Pill key={lang} label={lang} active />)}
          {profile.categories.slice(0, 2).map(cat => <Pill key={cat.id} label={cat.name} />)}
        </View>
        <View style={{marginTop: 16}}>
          <PrimaryButton label="Message" onPress={() => navigation.navigate('Chat', target)} />
        </View>
      </Screen>
      <View style={styles.profileCallBar}>
        <View>
          <Text style={styles.profileRate}>₹{perMinute}/min</Text>
          <Text style={styles.profileWallet}>
            Wallet: ₹{wallet ? wallet.coinBalance.toFixed(0) : '—'}{minutesAvailable !== null ? ` (~${minutesAvailable}m)` : ''}
          </Text>
        </View>
        <PrimaryButton label="Start Voice Call" onPress={() => navigation.navigate('OutgoingCall', target)} />
      </View>
    </View>
  );
}

export function UserProfileScreen({navigation}: ScreenProps) {
  const [profile, setProfile] = useState<MeProfile | null>(null);
  const [wallet, setWallet] = useState<WalletBalance | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [prof, wal] = await Promise.all([getMe(), getWalletBalance()]);
        setProfile(prof);
        setWallet(wal);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load profile');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <View style={[styles.screen, {justifyContent: 'center', alignItems: 'center'}]}>
        <ActivityIndicator color={Colors.primary} size="large" />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Header title="My Profile" right={<TouchableOpacity onPress={() => navigation.navigate('Settings')}><Icon name="settings" size={24} /></TouchableOpacity>} />
      <Screen>
        {error && <Text style={{color: Colors.error, marginBottom: 12}}>{error}</Text>}
        {profile && (
          <>
            <View style={styles.myProfileHero}>
              <Avatar uri={profile.avatarUrl} nickname={profile.nickname} size={88} online />
              <View>
                <Text style={styles.myProfileName}>{profile.nickname}</Text>
                <Text style={styles.myProfileMeta}>@{profile.userId} • {profile.ageGroup || '?'} years</Text>
                <Text style={styles.myProfileMeta}>{profile.preferredLanguages?.join(' • ') || 'No languages'}</Text>
              </View>
            </View>
            <TouchableOpacity onPress={() => navigation.navigate('Wallet')} style={styles.profileWalletCard}>
              <View>
                <Text style={styles.profileWalletLabel}>CallIn Wallet</Text>
                <Text style={styles.profileWalletAmount}>₹{wallet?.coinBalance.toFixed(2) || '0.00'}</Text>
              </View>
              <Text style={styles.profileRecharge}>Recharge</Text>
            </TouchableOpacity>
          </>
        )}
        {([
          ['Edit Profile', 'EditProfile'],
          ['Recent Calls', 'RecentCalls'],
          ['Become a Host', 'BecomeHost'],
          ['Host Dashboard', 'HostDashboard'],
          ['Settings & Safety', 'Settings'],
        ] as const).map(([label, route]) => (
          <TouchableOpacity key={label} onPress={() => navigation.navigate(route)} style={styles.settingsRow}><Text style={styles.settingsRowText}>{label}</Text><Icon name="chevron-right" size={22} color={Colors.textSecondary} /></TouchableOpacity>
        ))}
      </Screen>
      <BottomNav navigation={navigation} active="Profile" />
    </View>
  );
}

export function EditProfileScreen({navigation}: ScreenProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nickname, setNickname] = useState('');
  const [bio, setBio] = useState('');
  const [city, setCity] = useState('');
  const [preferredLanguages, setPreferredLanguages] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [newLanguage, setNewLanguage] = useState('');
  const [profile, setProfile] = useState<MeProfile | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await getMe();
        setProfile(data);
        setNickname(data.nickname || '');
        setBio(data.bio || '');
        setCity(data.city || '');
        setPreferredLanguages(data.preferredLanguages || []);
        setLoading(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load profile');
        setLoading(false);
      }
    })();
  }, []);

  const trimmedNickname = nickname.trim();
  const nicknameError =
    trimmedNickname.length < 2 || trimmedNickname.length > 50 ? 'Display name must be 2 to 50 characters' : null;

  const saveChanges = async (changes: {nickname?: string; preferredLanguages?: string[]; avatarUrl?: string; bio?: string; city?: string}) => {
    if (saving) {
      return false;
    }
    setSaving(true);
    try {
      const updated = await updateProfile(changes);
      setProfile(updated);
      setError(null);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async () => {
    if (!profile) {
      return;
    }
    if (nicknameError) {
      setError(nicknameError);
      return;
    }
    // Only send fields that changed so untouched profile data is preserved.
    const changes: {nickname?: string; preferredLanguages?: string[]; bio?: string; city?: string} = {};
    if (trimmedNickname !== profile.nickname) {
      changes.nickname = trimmedNickname;
    }
    if (bio.trim() !== (profile.bio || '')) {
      changes.bio = bio.trim();
    }
    if (city.trim() !== (profile.city || '')) {
      changes.city = city.trim();
    }
    if (preferredLanguages.join('|') !== (profile.preferredLanguages || []).join('|')) {
      changes.preferredLanguages = preferredLanguages;
    }
    if (Object.keys(changes).length === 0 || (await saveChanges(changes))) {
      navigation.goBack();
    }
  };

  const addLanguage = () => {
    const value = newLanguage.trim();
    if (!value || value.length > 30 || preferredLanguages.length >= 10) {
      return;
    }
    if (!preferredLanguages.some(l => l.toLowerCase() === value.toLowerCase())) {
      setPreferredLanguages([...preferredLanguages, value]);
    }
    setNewLanguage('');
  };

  if (loading) {
    return (
      <View style={styles.screen}>
        <Header title="Edit Profile" onBack={() => navigation.goBack()} />
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Header title="Edit Profile" onBack={() => navigation.goBack()} />
      <Screen>
        {error && <Text style={[styles.inputLabel, {color: Colors.error}]}>{error}</Text>}
        <View style={styles.editAvatarWrap}><Avatar uri={profile?.avatarUrl} nickname={profile?.nickname} size={96} />{!!profile?.avatarUrl && <TouchableOpacity accessibilityRole="button" disabled={saving} onPress={() => saveChanges({avatarUrl: ''})} style={styles.editAvatarButton}><Text style={styles.editAvatarText}>Use default avatar</Text></TouchableOpacity>}</View>
        <Text style={styles.inputLabel}>Display Name</Text>
        <TextInput value={nickname} onChangeText={setNickname} style={styles.formInput} editable={!saving} maxLength={50} accessibilityLabel="Display name" />
        {nicknameError && nickname.length > 0 && <Text accessibilityRole="alert" style={{color: Colors.error, fontSize: 12}}>{nicknameError}</Text>}
        <Text style={styles.inputLabel}>City</Text>
        <TextInput value={city} onChangeText={setCity} style={styles.formInput} editable={!saving} maxLength={50} accessibilityLabel="City" />
        <Text style={styles.inputLabel}>About You</Text>
        <TextInput value={bio} onChangeText={setBio} style={[styles.formInput, {minHeight: 96, textAlignVertical: 'top'}]} editable={!saving} maxLength={300} multiline accessibilityLabel="About you" />
        <Text style={styles.sectionTitleBlock}>Languages You Speak</Text>
        <View style={styles.chipWrap}>
          {preferredLanguages.map(lang => (
            <Pill key={lang} label={lang} active onPress={() => setPreferredLanguages(preferredLanguages.filter(l => l !== lang))} />
          ))}
          <TextInput value={newLanguage} onChangeText={setNewLanguage} onSubmitEditing={addLanguage} placeholder="Add language" placeholderTextColor={Colors.textMuted} style={[styles.formInput, {minWidth: 140}]} maxLength={30} returnKeyType="done" accessibilityLabel="Add language" />
        </View>
        <PrimaryButton label={saving ? 'Saving...' : 'Save Changes'} onPress={handleSave} disabled={saving || !!nicknameError} />
      </Screen>
    </View>
  );
}

let currentActiveCallContext: {
  call: CallToken;
  peerName: string;
  peerAvatarUrl?: string;
  isCaller: boolean;
} | null = null;

export function RandomVoiceMatchingScreen({navigation}: ScreenProps) {
  const [seconds, setSeconds] = useState(0);
  const [wallet, setWallet] = useState(0);
  const [matchStatus, setMatchStatus] = useState('Searching...');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let pollTimer: ReturnType<typeof setTimeout> | undefined;
    getWalletBalance().then(w => {
      if (active) setWallet(w.coinBalance);
    }).catch(() => undefined);

    startRandomMatch()
      .then(res => {
        if (!active) return;
        setMatchStatus(res.status || 'SEARCHING');
        if (res.status === 'MATCHED' && res.peerUserId) {
          navigation.replace('OutgoingCall', {
            userId: res.peerUserId,
            nickname: res.peerNickname,
          });
          return;
        }
        const poll = async () => {
          if (!active) return;
          try {
            const st = await getRandomMatchStatus();
            if (!active) return;
            setMatchStatus(st.status);
            if (st.status === 'MATCHED' && st.peerUserId) {
              navigation.replace('OutgoingCall', {
                userId: st.peerUserId,
                nickname: st.peerNickname,
              });
              return;
            }
          } catch {
            // Transient poll error
          }
          if (active) pollTimer = setTimeout(poll, 2500);
        };
        pollTimer = setTimeout(poll, 2500);
      })
      .catch(err => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to start random match');
        }
      });

    const timer = setInterval(() => setSeconds(value => value + 1), 1000);
    return () => {
      active = false;
      clearInterval(timer);
      if (pollTimer) clearTimeout(pollTimer);
      cancelRandomMatch().catch(() => undefined);
    };
  }, [navigation]);

  return (
    <View style={styles.matchingScreen}>
      <View style={styles.matchingHeader}><Text style={styles.matchingTitle}>Random Match</Text><Text style={styles.walletCompact}>₹{wallet}</Text></View>
      <View style={styles.matchingCenter}>
        <View style={styles.matchingOrbit}><View style={styles.matchingCore}><Text style={styles.matchingWave}>~</Text></View></View>
        <Text style={styles.matchingHeadline}>{error ? 'Match unavailable' : 'Finding a friendly voice...'}</Text>
        <Text style={styles.matchingSubtitle}>{error || `Status: ${matchStatus}`}</Text>
        <Text style={styles.matchingTimer}>{seconds}s</Text>
      </View>
      <PrimaryButton
        label="Cancel"
        onPress={() => {
          cancelRandomMatch().catch(() => undefined);
          navigation.goBack();
        }}
        style={styles.cancelMatch}
      />
    </View>
  );
}

export function OutgoingCallScreen({navigation, route}: TargetScreenProps<'OutgoingCall'>) {
  const {contentWidth} = useResponsive();
  const [status, setStatus] = useState<'resolving' | 'ringing' | 'failed'>('resolving');
  const [error, setError] = useState<string | null>(null);
  const [callSessionId, setCallSessionId] = useState<string | null>(null);
  const [peer, setPeer] = useState<DiscoverHost | null>(null);
  const [rate, setRate] = useState<number | null>(null);
  const [balance, setBalance] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const me = await getMe().catch(() => null);
      const resolution = resolveTarget(route.params, me?.userId);
      if (!me || !resolution.ok) {
        if (active) {
          setError(resolution.ok ? 'You must be signed in to place a call.' : describeTargetError(resolution.reason));
          setStatus('failed');
        }
        return;
      }
      try {
        const [listener, token] = await Promise.all([
          getListenerProfile(resolution.target.userId).catch(() => null),
          initiateCall(me.userId, resolution.target.userId),
        ]);
        if (active) {
          setPeer(listener);
          setCallSessionId(token.callSessionId);
          setRate(token.ratePerMinuteCoins);
          setBalance(token.callerBalance ?? null);
          setStatus('ringing');
          currentActiveCallContext = {
            call: token,
            peerName: listener?.nickname ?? route.params?.nickname ?? 'Listener',
            peerAvatarUrl: listener?.avatarUrl,
            isCaller: true,
          };
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Could not place the call');
          setStatus('failed');
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [route.params]);

  const handleEnd = async () => {
    if (callSessionId) {
      await endCall(callSessionId).catch(() => undefined);
    }
    navigation.goBack();
  };

  const name = peer?.nickname ?? route.params?.nickname ?? 'Unknown';
  return (
    <View style={styles.callScreen}>
      <View style={[styles.callInner, {maxWidth: Math.min(contentWidth, 520)}]}>
        <View style={styles.callTop}>
          <Text style={styles.callStatus}>{status === 'failed' ? 'Call failed' : status === 'resolving' ? 'Connecting...' : 'Calling...'}</Text>
          <View style={styles.callRates}>
            {rate !== null && <Text style={styles.callRate}>₹{rate}/min</Text>}
            {balance !== null && <Text style={styles.callWallet}>• Wallet ₹{balance}</Text>}
          </View>
        </View>
        <View style={styles.callCenter}>
          <View style={styles.callAvatarRing}>
            <Avatar uri={peer?.avatarUrl} nickname={name} size={128} border={false} photoHidden={peer?.photoHidden} />
          </View>
          <Text style={styles.callName} numberOfLines={2}>{name}</Text>
          {error ? (
            <Text accessibilityRole="alert" style={[styles.callMeta, {color: Colors.error}]}>{error}</Text>
          ) : (
            <Text style={styles.callMeta}>{status === 'ringing' ? 'Ringing' : 'Please wait'}</Text>
          )}
        </View>
        <View style={styles.callControls}>
          <CircleButton label={status === 'failed' ? 'Back' : 'End'} symbol="call-end" danger onPress={handleEnd} />
        </View>
      </View>
    </View>
  );
}

export function IncomingCallScreen({navigation}: ScreenProps) {
  const {contentWidth} = useResponsive();
  const [incoming, setIncoming] = useState<IncomingCall | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadIncoming = async () => {
      try {
        const list = await getIncomingCalls();
        if (active) {
          setIncoming(list[0] ?? null);
          setLoading(false);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to check incoming calls');
          setLoading(false);
        }
      }
    };
    void loadIncoming();
    const timer = setInterval(() => {
      void loadIncoming();
    }, 3000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const handleDecline = async () => {
    if (!incoming || busy) {
      navigation.goBack();
      return;
    }
    setBusy(true);
    await rejectCall(incoming.callSessionId).catch(() => undefined);
    setBusy(false);
    navigation.goBack();
  };

  const handleAccept = async () => {
    if (!incoming || busy) return;
    setBusy(true);
    try {
      const token = await acceptCall(incoming.callSessionId);
      currentActiveCallContext = {
        call: token,
        peerName: incoming.callerNickname,
        peerAvatarUrl: incoming.callerAvatarUrl,
        isCaller: false,
      };
      navigation.replace('ActiveCall');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Call is no longer available');
      setBusy(false);
    }
  };

  return (
    <View style={styles.callScreen}>
      <View style={[styles.callInner, {maxWidth: Math.min(contentWidth, 520)}]}>
        <View style={styles.incomingTop}>
          <Text style={styles.incomingLabel}>Incoming voice call</Text>
          <Text style={styles.callRate}>
            {incoming ? `₹${incoming.ratePerMinuteCoins}/min • Free to answer` : 'Free • No charge to answer'}
          </Text>
        </View>
        <View style={styles.callCenter}>
          {loading ? (
            <ActivityIndicator color={Colors.primary} size="large" />
          ) : incoming ? (
            <>
              <View style={styles.callAvatarRing}><Avatar uri={incoming.callerAvatarUrl} nickname={incoming.callerNickname} size={128} online /></View>
              <Text style={styles.callName}>{incoming.callerNickname}</Text>
              <Text style={styles.callMeta}>{incoming.categoryName || 'Casual Chit-Chat'}</Text>
            </>
          ) : (
            <>
              <Text style={styles.callName}>No incoming call</Text>
              <Text style={styles.callMeta}>{error || 'Waiting for a caller to ring you'}</Text>
            </>
          )}
        </View>
        <View style={styles.incomingActions}>
          <CircleButton label="Decline" symbol="call-end" danger onPress={handleDecline} />
          {incoming && <CircleButton label="Accept" symbol="call" active onPress={handleAccept} />}
        </View>
      </View>
    </View>
  );
}

export function ActiveVoiceCallScreen({navigation}: ScreenProps) {
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(true);
  const [connected, setConnected] = useState(false);
  const [statusLabel, setStatusLabel] = useState('Connecting...');
  const [seconds, setSeconds] = useState(0);
  const [wallet, setWallet] = useState(0);
  const {contentWidth} = useResponsive();
  const ctx = currentActiveCallContext;

  useEffect(() => {
    getWalletBalance().then(w => setWallet(w.coinBalance)).catch(() => undefined);
    if (!ctx) {
      setStatusLabel('No active call session');
      return;
    }

    let cancelled = false;
    let audioSession: AudioEngineSession | null = null;
    let pollTimeout: ReturnType<typeof setTimeout> | undefined;
    let remoteJoined = false;
    let confirmed = false;

    const tryConfirm = async () => {
      if (!ctx.isCaller || !remoteJoined || confirmed || cancelled) return;
      confirmed = true;
      try {
        await confirmCallAudio(ctx.call.callSessionId);
        if (!cancelled) {
          setConnected(true);
          setStatusLabel('Connected');
        }
      } catch {
        confirmed = false;
      }
    };

    const poll = async () => {
      if (cancelled) return;
      try {
        const st = await getCallStatus(ctx.call.callSessionId);
        if (cancelled) return;
        if (st.status === 'CONNECTED') {
          setConnected(true);
          setStatusLabel('Connected');
        } else if (st.status === 'COMPLETED' || st.status === 'REJECTED' || st.status === 'MISSED' || st.status === 'FAILED') {
          setStatusLabel(st.status);
          audioSession?.leaveAndDestroy();
          return;
        }
      } catch {
        // Ignore transient poll error
      }
      if (!cancelled) pollTimeout = setTimeout(poll, 2000);
    };

    audioSession = startAudioCallSession(
      ctx.call.agoraAppId,
      ctx.call.agoraToken,
      ctx.call.channelName,
      {
        onLocalJoined: () => {
          if (!cancelled && !connected) setStatusLabel('Audio channel joined');
        },
        onRemoteJoined: () => {
          remoteJoined = true;
          void tryConfirm();
        },
        onRemoteLeft: () => {
          if (!cancelled) {
            setStatusLabel('Call ended');
            audioSession?.leaveAndDestroy();
          }
        },
      },
    );

    void poll();
    const timer = setInterval(() => {
      if (!cancelled && connected) setSeconds(s => s + 1);
    }, 1000);

    return () => {
      cancelled = true;
      if (pollTimeout) clearTimeout(pollTimeout);
      clearInterval(timer);
      audioSession?.leaveAndDestroy();
    };
  }, [ctx, connected]);

  const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');
  const rate = ctx?.call.ratePerMinuteCoins ?? 0;
  const minsLeft = rate > 0 ? Math.floor(wallet / rate) : 0;

  const handleEndCall = async () => {
    if (ctx) {
      await endCall(ctx.call.callSessionId).catch(() => undefined);
      currentActiveCallContext = null;
    }
    navigation.navigate('RecentCalls');
  };

  return (
    <View style={styles.activeCallScreen}>
      <View style={[styles.callInner, {maxWidth: Math.min(contentWidth, 520)}]}>
        <View style={styles.activeCallHeader}>
          <View style={styles.connectedPill}><View style={styles.liveDot} /><Text style={styles.connectedText}>{statusLabel}</Text></View>
          <TouchableOpacity onPress={() => navigation.navigate('Settings')} style={styles.safetyPill}><Text style={styles.safetyText}>Safety</Text></TouchableOpacity>
        </View>
        <View style={styles.callCenter}>
          <View style={styles.callAvatarRing}><Avatar uri={ctx?.peerAvatarUrl} nickname={ctx?.peerName ?? 'Listener'} size={128} /></View>
          <Text style={styles.callName}>{ctx?.peerName ?? 'Active Call'}</Text>
          <Text style={styles.callTimer}>{mins}:{secs}</Text>
          <Text style={styles.waveTextLarge}>▂▅▂▆▃▅▂</Text>
          <View style={styles.callStats}>
            <View style={styles.callStat}><Text style={styles.callStatLabel}>Rate</Text><Text style={styles.callStatValueAmber}>₹{rate}/min</Text></View>
            <View style={styles.callStat}><Text style={styles.callStatLabel}>Wallet</Text><Text style={styles.callStatValue}>₹{wallet}</Text></View>
            <View style={styles.callStat}><Text style={styles.callStatLabel}>Time left</Text><Text style={styles.callStatValueCyan}>~{minsLeft}m</Text></View>
          </View>
        </View>
        <View style={styles.callControls}>
          <CircleButton label={muted ? 'Unmute' : 'Mute'} symbol="mic-off" active={muted} onPress={() => setMuted(value => !value)} />
          <CircleButton label="Speaker" symbol="volume-up" active={speaker} onPress={() => setSpeaker(value => !value)} />
          <CircleButton label="End" symbol="call-end" danger onPress={handleEndCall} />
        </View>
      </View>
    </View>
  );
}

export function RecentCallsScreen({navigation}: ScreenProps) {
  const [calls, setCalls] = useState<CallHistoryItem[]>([]);
  const [wallet, setWallet] = useState<WalletBalance | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [callHist, wal] = await Promise.all([getCallHistory(), getWalletBalance()]);
        setCalls(callHist);
        setWallet(wal);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load call history');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <View style={[styles.screen, {justifyContent: 'center', alignItems: 'center'}]}>
        <ActivityIndicator color={Colors.primary} size="large" />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Header title="Recent Calls" onBack={() => navigation.goBack()} right={<Text style={styles.walletCompact}>₹{wallet?.coinBalance.toFixed(2) || '0.00'}</Text>} />
      <Screen>
        {error && <Text style={{color: Colors.error, marginBottom: 12}}>{error}</Text>}
        {calls.length === 0 ? (
          <View style={{alignItems: 'center', paddingVertical: 40}}>
            <Text style={{color: Colors.textSecondary}}>No call history yet</Text>
          </View>
        ) : (
          calls.map(call => (
            <TouchableOpacity key={call.callSessionId} onPress={() => navigation.navigate('PersonProfile', {userId: call.peerUserId, nickname: call.peerNickname})} style={styles.recentRow}>
              <Avatar uri={call.peerAvatarUrl} nickname={call.peerNickname} size={52} />
              <View style={styles.recentInfo}>
                <Text style={[styles.recentName, call.status === 'MISSED' && styles.recentMissed]}>{call.peerNickname}</Text>
                <Text style={styles.recentStatus}>{call.role === 'CALLER' ? 'Outgoing' : 'Incoming'} • {Math.floor(call.durationSeconds / 60)}m {call.durationSeconds % 60}s</Text>
                <Text style={styles.recentTime}>{new Date(call.initiatedAt).toLocaleDateString()}</Text>
              </View>
              <Text style={[styles.recentAmount, call.totalCoinsCharged === 0 && styles.recentAmountFree]}>
                {call.totalCoinsCharged === 0 ? 'Free' : `₹${call.totalCoinsCharged}`}
              </Text>
            </TouchableOpacity>
          ))
        )}
      </Screen>
    </View>
  );
}

let currentVoiceRoomContext: {
  id: string;
  title: string;
  topic: string;
  pricePerMinuteCoins: number;
  hostName: string;
} | null = null;

export function VoiceRoomsScreen({navigation}: ScreenProps) {
  const {columns, isTablet} = useResponsive();
  const [loading, setLoading] = useState(true);
  const [rooms, setRooms] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [wallet, setWallet] = useState(0);

  useEffect(() => {
    (async () => {
      try {
        const [roomsData, walletData] = await Promise.all([
          getVoiceRooms(),
          getWalletBalance(),
        ]);
        setRooms(roomsData);
        setWallet(walletData.coinBalance);
        setLoading(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load rooms');
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return (
      <View style={styles.screen}>
        <Header title="Voice Rooms" right={<Text style={styles.walletCompact}>₹{wallet}</Text>} />
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Header title="Voice Rooms" right={<Text style={styles.walletCompact}>₹{wallet}</Text>} />
      <Screen>
        {error && <Text style={[styles.inputLabel, {color: Colors.error}]}>{error}</Text>}
        <View style={styles.createRoomCard}>
          <Icon name="mic" size={22} color={Colors.secondary} />
          <Text style={styles.createRoomTitle}>Start your own hangout room</Text>
          <PrimaryButton label="Create Room" onPress={() => navigation.navigate('LiveRoom')} style={styles.createRoomButton} />
        </View>
        <Text style={styles.sectionTitleBlock}>Live Now ({rooms.length})</Text>
        {rooms.length === 0 ? (
          <Text style={styles.settingsDetailText}>No live rooms at the moment</Text>
        ) : (
          <View style={[styles.roomGrid, {flexDirection: isTablet ? 'row' : 'column'}]}>
            {rooms.map(room => (
              <TouchableOpacity
                key={room.id}
                onPress={() => {
                  currentVoiceRoomContext = {
                    id: room.id,
                    title: room.title,
                    topic: room.topic,
                    pricePerMinuteCoins: room.pricePerMinuteCoins,
                    hostName: room.hostName,
                  };
                  navigation.navigate('LiveRoom');
                }}
                style={[styles.roomCard, isTablet ? {width: `${100 / columns - 2}%`} : undefined]}>
                <View style={styles.roomTop}>
                  <View style={styles.roomTopicPill}>
                    <Text style={styles.roomTopicText}>{room.topic}</Text>
                  </View>
                  <Text style={[styles.roomPrice, room.pricePerMinuteCoins === 0 && styles.roomPriceFree]}>
                    {room.pricePerMinuteCoins === 0 ? 'Free' : `₹${room.pricePerMinuteCoins}/min`}
                  </Text>
                </View>
                <Text style={styles.roomTitle}>{room.title}</Text>
                <View style={styles.roomBottom}>
                  <View style={styles.roomAvatars}>
                    <Avatar uri={room.hostAvatarUrl} nickname={room.hostName} size={34} />
                  </View>
                  <Text style={styles.roomPeople}>{room.currentListeners} listening</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </Screen>
      <BottomNav navigation={navigation} active="Rooms" />
    </View>
  );
}

export function LiveVoiceRoomScreen({navigation}: ScreenProps) {
  const [participants, setParticipants] = useState<VoiceRoomParticipant[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const room = currentVoiceRoomContext;

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const me = await getMe().catch(() => null);
        if (active && me) setUserId(me.userId);
        if (room && me) {
          await joinVoiceRoom(room.id, me.userId).catch(() => undefined);
          const list = await getVoiceRoomParticipants(room.id).catch(() => []);
          if (active) setParticipants(list);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [room]);

  const handleLeave = async () => {
    if (room && userId) {
      await leaveVoiceRoom(room.id, userId).catch(() => undefined);
    }
    currentVoiceRoomContext = null;
    navigation.goBack();
  };

  return (
    <View style={styles.screen}>
      <Header title={room?.title || 'Live Voice Room'} onBack={handleLeave} right={<Text style={styles.liveCount}>{participants.length}</Text>} />
      <Screen>
        <View style={styles.roomBanner}>
          <View style={styles.roomBannerTop}>
            <Text style={styles.roomTopicText}>{room?.topic || 'Social Hangout'}</Text>
            <Text style={styles.freeRoom}>{room && room.pricePerMinuteCoins > 0 ? `₹${room.pricePerMinuteCoins}/min` : 'Free Room'}</Text>
          </View>
          <Text style={styles.roomBannerTitle}>{room?.title || 'Select a room from Voice Rooms'}</Text>
        </View>
        {loading ? (
          <ActivityIndicator color={Colors.primary} size="large" style={{marginTop: 24}} />
        ) : (
          <>
            <Text style={styles.sectionTitleBlock}>Participants ({participants.length})</Text>
            {participants.length === 0 ? (
              <Text style={styles.settingsDetailText}>No active participants yet.</Text>
            ) : (
              <View style={styles.stageGrid}>
                {participants.map((p, index) => (
                  <View key={p.userId || p.nickname} style={styles.stagePerson}>
                    <Avatar uri={p.avatarUrl} nickname={p.nickname} size={74} />
                    <Text style={styles.stageName}>{p.nickname}</Text>
                    {index === 0 && <View style={styles.hostBadge}><Text style={styles.hostBadgeText}>Host</Text></View>}
                  </View>
                ))}
              </View>
            )}
          </>
        )}
      </Screen>
      <View style={styles.roomControls}>
        <CircleButton label="Leave" symbol="call-end" danger onPress={handleLeave} />
      </View>
    </View>
  );
}

export function BecomeAHostScreen({navigation}: ScreenProps) {
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<number[]>([]);
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>(['Hindi', 'English']);
  const [selectedRate, setSelectedRate] = useState('10');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await getCategories();
        setCategories(data);
        setLoading(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load categories');
        setLoading(false);
      }
    })();
  }, []);

  const handleSubmit = async () => {
    if (!selectedLanguages.length || !selectedCategories.length || !selectedRate) {
      setError('Please fill all fields');
      return;
    }
    setSubmitting(true);
    try {
      const me = await getMe();
      await updateProfile({preferredLanguages: selectedLanguages});
      await applyAsHost({
        userId: me.userId,
        categoryIds: selectedCategories,
        pricePerMinuteCoins: parseInt(selectedRate, 10),
      });
      setError(null);
      navigation.navigate('HostDashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit application');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.screen}>
        <Header title="Become a Host" onBack={() => navigation.goBack()} />
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Header title="Become a Host" onBack={() => navigation.goBack()} />
      <Screen>
        {error && <Text style={[styles.inputLabel, {color: Colors.error}]}>{error}</Text>}
        <View style={styles.hostHero}><Text style={styles.hostHeroTitle}>Share your voice & earn</Text><Text style={styles.hostHeroText}>Build a community through thoughtful 1:1 conversations.</Text></View>
        <Text style={styles.sectionTitleBlock}>Preferred Languages</Text>
        <View style={styles.chipWrap}>
          {selectedLanguages.map(lang => (
            <Pill key={lang} label={lang} active onPress={() => setSelectedLanguages(selectedLanguages.filter(l => l !== lang))} />
          ))}
          <Pill label="+ Add" />
        </View>
        <Text style={styles.sectionTitleBlock}>Topics You Enjoy</Text>
        <View style={styles.chipWrap}>
          {categories.map(cat => (
            <Pill 
              key={cat.id} 
              label={cat.name} 
              active={selectedCategories.includes(cat.id)} 
              onPress={() => {
                setSelectedCategories(selectedCategories.includes(cat.id)
                  ? selectedCategories.filter(id => id !== cat.id)
                  : [...selectedCategories, cat.id]
                );
              }}
            />
          ))}
        </View>
        <Text style={styles.sectionTitleBlock}>Requested Call Rate</Text>
        <View style={styles.rateOptions}>
          {['8', '10', '15'].map(rate => (
            <TouchableOpacity key={rate} onPress={() => setSelectedRate(rate)} style={[styles.rateOption, selectedRate === rate && styles.rateOptionActive]}>
              <Text style={[styles.rateOptionText, selectedRate === rate && styles.rateOptionTextActive]}>{`₹${rate}/m`}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <PrimaryButton label={submitting ? 'Submitting...' : 'Submit for Review'} onPress={handleSubmit} disabled={submitting} />
      </Screen>
    </View>
  );
}

export function HostDashboardScreen({navigation}: ScreenProps) {
  const [loading, setLoading] = useState(true);
  const [online, setOnline] = useState(true);
  const [hostData, setHostData] = useState<DiscoverHost | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await getListenerMe();
        setHostData(data);
        setOnline(data.isOnline ?? true);
        setLoading(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load dashboard');
        setLoading(false);
      }
    })();
  }, []);

  const handleToggleOnline = async (newStatus: boolean) => {
    setOnline(newStatus);
    try {
      await updateListenerOnlineStatus(newStatus);
      setError(null);
    } catch (err) {
      setOnline(!newStatus);
      setError(err instanceof Error ? err.message : 'Failed to update status');
    }
  };

  if (loading) {
    return (
      <View style={styles.screen}>
        <Header title="Host Dashboard" onBack={() => navigation.goBack()} />
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Header title="Host Dashboard" onBack={() => navigation.goBack()} right={<View style={[styles.connectedPill, online && {backgroundColor: Colors.successContainer}]}><View style={styles.liveDot} /><Text numberOfLines={1} style={styles.connectedText}>{online ? 'Online' : 'Offline'}</Text></View>} />
      <Screen>
        {error && <Text style={[styles.inputLabel, {color: Colors.error}]}>{error}</Text>}
        <View style={styles.hostStatusCard}>
          <View style={styles.hostStatusRow}>
            <View>
              <Text style={styles.hostStatusTitle}>Accepting Voice Calls</Text>
              <Text style={styles.hostStatusText}>Visible in Explore & Random Match</Text>
            </View>
            <TouchableOpacity onPress={() => handleToggleOnline(!online)} style={[styles.toggle, online && styles.toggleActive]}>
              <View style={[styles.toggleKnob, online && styles.toggleKnobActive]} />
            </TouchableOpacity>
          </View>
          <View style={styles.currentRateRow}>
            <View>
              <Text style={styles.hostStatusText}>Your current rate</Text>
              <Text style={styles.currentRate}>₹{hostData?.pricePerMinuteCoins}/min</Text>
            </View>
            <Pill label="Edit Rate" />
          </View>
        </View>
        <View style={styles.hostMetricGrid}>
          <View style={styles.hostMetric}>
            <Text style={styles.hostMetricLabel}>Rating</Text>
            <Text style={styles.hostMetricAmber}>{hostData?.ratingAvg?.toFixed(1) || '0.0'}</Text>
            <Text style={styles.hostMetricText}>{hostData?.totalReviews || 0} reviews</Text>
          </View>
          <View style={styles.hostMetric}>
            <Text style={styles.hostMetricLabel}>Calls</Text>
            <Text style={styles.hostMetricValue}>{hostData?.totalCallsCompleted || 0}</Text>
            <Text style={styles.hostMetricText}>completed</Text>
          </View>
        </View>
        <View style={styles.availableCard}>
          <View>
            <Text style={styles.hostStatusText}>Available Balance</Text>
            <Text style={styles.availableAmount}>₹0.00</Text>
          </View>
          <View style={styles.availableActions}>
            <Pill label="Earnings" onPress={() => navigation.navigate('HostEarnings')} />
            <Pill label="Withdraw" accent onPress={() => navigation.navigate('HostWithdrawal')} />
          </View>
        </View>
        <Text style={styles.sectionTitleBlock}>Languages</Text>
        <View style={styles.chipWrap}>
          {hostData?.languages?.map(lang => (
            <Pill key={lang} label={lang} active />
          ))}
        </View>
      </Screen>
    </View>
  );
}

export function HostEarningsScreen({navigation}: ScreenProps) {
  const [loading, setLoading] = useState(true);
  const [history, setHistory] = useState<CallHistoryItem[]>([]);
  const [availableInr, setAvailableInr] = useState(0);

  useEffect(() => {
    Promise.all([getCallHistory(), getMyPayouts()])
      .then(([calls, payouts]) => {
        const listenerCalls = calls.filter(c => c.role === 'LISTENER');
        const totalEarned = listenerCalls.reduce((sum, c) => sum + (c.listenerCoinsEarned || 0), 0);
        const totalRedeemed = payouts.reduce((sum, p) => sum + p.coinsRedeemed, 0);
        setHistory(listenerCalls);
        setAvailableInr(Math.max(0, totalEarned - totalRedeemed));
      })
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, []);

  const totalCalls = history.length;
  const totalMinutes = Math.round(history.reduce((sum, c) => sum + (c.durationSeconds || 0), 0) / 60);
  const totalEarnedAll = history.reduce((sum, c) => sum + (c.listenerCoinsEarned || 0), 0);
  const avgPerCall = totalCalls > 0 ? Math.round(totalEarnedAll / totalCalls) : 0;

  return (
    <View style={styles.screen}>
      <Header title="Host Earnings" onBack={() => navigation.goBack()} />
      <Screen>
        {loading ? (
          <ActivityIndicator color={Colors.primary} size="large" style={{marginTop: 32}} />
        ) : (
          <>
            <View style={styles.earningsHero}>
              <Text style={styles.earningsHeroLabel}>Available Earnings</Text>
              <Text style={styles.earningsHeroAmount}>₹{availableInr.toLocaleString('en-IN')}.00</Text>
              <Text style={styles.earningsHeroMeta}>Live Ledger Summary</Text>
            </View>
            <View style={styles.periodTabs}><Pill label="All Time" active /><Pill label="Withdraw" onPress={() => navigation.navigate('HostWithdrawal')} /></View>
            <View style={styles.earningsStats}>
              <View style={styles.earningsStat}><Text style={styles.earningsStatLabel}>Calls</Text><Text style={styles.earningsStatValue}>{totalCalls}</Text></View>
              <View style={styles.earningsStat}><Text style={styles.earningsStatLabel}>Minutes</Text><Text style={styles.earningsStatValue}>{totalMinutes}</Text></View>
              <View style={styles.earningsStat}><Text style={styles.earningsStatLabel}>Avg. / call</Text><Text style={styles.earningsStatValue}>₹{avgPerCall}</Text></View>
            </View>
            <Text style={styles.sectionTitleBlock}>Earnings History</Text>
            {history.length === 0 ? (
              <Text style={styles.settingsDetailText}>No completed listener calls yet.</Text>
            ) : (
              history.map(item => (
                <View key={item.callSessionId} style={styles.earningsHistoryRow}>
                  <View>
                    <Text style={styles.earningsHistoryTime}>{item.status}</Text>
                    <Text style={styles.earningsHistoryDetail}>
                      {item.peerNickname} • {Math.ceil((item.durationSeconds || 0) / 60)}m
                    </Text>
                  </View>
                  <Text style={styles.earningsHistoryAmount}>+₹{item.listenerCoinsEarned}</Text>
                </View>
              ))
            )}
          </>
        )}
      </Screen>
    </View>
  );
}

export function HostWithdrawalScreen({navigation}: ScreenProps) {
  const [loading, setLoading] = useState(true);
  const [coins, setCoins] = useState('');
  const [upiId, setUpiId] = useState('');
  const [panNumber, setPanNumber] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [estimatedAvailable, setEstimatedAvailable] = useState(0);

  useEffect(() => {
    (async () => {
      try {
        const [history, payouts] = await Promise.all([getCallHistory(), getMyPayouts()]);
        const earned = history.reduce((sum, call) => sum + (call.listenerCoinsEarned || 0), 0);
        const redeemed = payouts.reduce((sum, payout) => sum + payout.coinsRedeemed, 0);
        setEstimatedAvailable(Math.max(0, earned - redeemed));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load earnings');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const coinsValue = parseInt(coins || '0', 10);
  const hasValidPan = /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(panNumber.trim().toUpperCase());
  const tdsRate = hasValidPan ? 0.01 : 0.2;
  const tdsAmount = coinsValue * tdsRate;
  const netAmount = coinsValue - tdsAmount;

  const handleRequestPayout = async () => {
    if (submitting) {
      return;
    }
    if (!Number.isFinite(coinsValue) || coinsValue < 10) {
      setError('Minimum withdrawal is 10 earned coins');
      return;
    }
    if (!/^[a-zA-Z0-9._-]+@[a-zA-Z0-9]+$/.test(upiId.trim())) {
      setError('Enter a valid UPI ID, for example name@bank');
      return;
    }
    setSubmitting(true);
    try {
      await requestPayout({
        coinsToRedeem: coinsValue,
        upiId: upiId.trim(),
        panNumber: hasValidPan ? panNumber.trim().toUpperCase() : undefined,
      });
      setError(null);
      navigation.goBack();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to request payout');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.screen}>
        <Header title="Withdraw Earnings" onBack={() => navigation.goBack()} />
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Header title="Withdraw Earnings" onBack={() => navigation.goBack()} />
      <Screen>
        {error && <Text accessibilityRole="alert" style={[styles.inputLabel, {color: Colors.error}]}>{error}</Text>}
        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>Estimated earned coins (from call history)</Text>
          <Text style={styles.balanceAmount}>{estimatedAvailable}</Text>
        </View>
        <Text style={styles.inputLabel}>Coins to redeem (1 coin = ₹1)</Text>
        <TextInput
          value={coins}
          onChangeText={text => setCoins(text.replace(/\D/g, '').slice(0, 9))}
          keyboardType="number-pad"
          style={styles.withdrawInput}
          editable={!submitting}
          accessibilityLabel="Coins to redeem"
        />
        <View style={styles.withdrawChips}>
          {estimatedAvailable > 0 && (
            <Pill label={`All ${estimatedAvailable}`} active={coins === String(estimatedAvailable)} onPress={() => setCoins(String(estimatedAvailable))} />
          )}
        </View>
        <Text style={styles.inputLabel}>UPI ID</Text>
        <TextInput
          value={upiId}
          onChangeText={setUpiId}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="name@bank"
          placeholderTextColor={Colors.textMuted}
          style={styles.withdrawInput}
          editable={!submitting}
          accessibilityLabel="UPI ID"
        />
        <Text style={styles.inputLabel}>PAN (optional, reduces TDS to 1%)</Text>
        <TextInput
          value={panNumber}
          onChangeText={text => setPanNumber(text.toUpperCase().slice(0, 10))}
          autoCapitalize="characters"
          autoCorrect={false}
          style={styles.withdrawInput}
          editable={!submitting}
          accessibilityLabel="PAN number"
        />
        <View style={styles.withdrawSummary}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Withdrawal</Text>
            <Text style={styles.summaryValue}>{`₹${coinsValue.toFixed(2)}`}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>{`TDS (${hasValidPan ? '1' : '20'}%)`}</Text>
            <Text style={styles.summaryValue}>{`₹${tdsAmount.toFixed(2)}`}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>You receive</Text>
            <Text style={styles.summaryAccent}>{`₹${netAmount.toFixed(2)}`}</Text>
          </View>
        </View>
        <PrimaryButton
          label={submitting ? 'Requesting...' : 'Confirm Withdrawal'}
          onPress={handleRequestPayout}
          disabled={submitting}
        />
      </Screen>
    </View>
  );
}

function ToggleRow({label, value, disabled, onChange}: {label: string; value: boolean; disabled?: boolean; onChange: (value: boolean) => void}) {
  return (
    <View style={styles.settingsDetailRow}>
      <Text style={[styles.settingsRowText, {flex: 1, paddingRight: 12}]}>{label}</Text>
      <Switch
        accessibilityLabel={label}
        disabled={disabled}
        value={value}
        onValueChange={onChange}
        trackColor={{false: Colors.surfaceHigh, true: Colors.primary}}
      />
    </View>
  );
}

function OptionRow({label, value, options, disabled, onChange}: {label: string; value: string; options: Array<[string, string]>; disabled?: boolean; onChange: (value: string) => void}) {
  return (
    <View style={styles.settingsDetailRow}>
      <View style={{flex: 1}}>
        <Text style={styles.settingsRowText}>{label}</Text>
        <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8}}>
          {options.map(([key, text]) => (
            <Pill key={key} label={text} active={value === key} onPress={disabled ? undefined : () => onChange(key)} />
          ))}
        </View>
      </View>
    </View>
  );
}

export function SettingsSafetyScreen({navigation}: ScreenProps) {
  const {hidePhotos, setHidePhotos} = usePrivacy();
  const [loading, setLoading] = useState(true);
  const [meId, setMeId] = useState<string | null>(null);
  const [blockedUsers, setBlockedUsers] = useState<BlockedUser[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [settings, setSettings] = useState<PrivacySettings | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const me = await getMe();
        setMeId(me.userId);
        setBlockedUsers(await getBlockedUsers(me.userId));
        setSettings(await getSettings());
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load settings');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const changeSetting = async (patch: Partial<PrivacySettings>) => {
    if (!settings || savingSettings) {
      return;
    }
    const previous = settings;
    const current: Omit<PrivacySettings, 'updatedAt'> = {
      photoVisibility: settings.photoVisibility,
      showOnlineStatus: settings.showOnlineStatus,
      profileVisibility: settings.profileVisibility,
      messagePermission: settings.messagePermission,
      pushNewMessagesEnabled: settings.pushNewMessagesEnabled,
      pushIncomingCallsEnabled: settings.pushIncomingCallsEnabled,
      pushPayoutUpdatesEnabled: settings.pushPayoutUpdatesEnabled,
    };
    setSettings({...settings, ...patch});
    setSavingSettings(true);
    try {
      setSettings(await updateSettings({...current, ...patch}));
      setError(null);
      setNotice('Settings saved');
    } catch (err) {
      setSettings(previous);
      setNotice(null);
      setError(err instanceof Error ? err.message : 'Could not save settings');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleUnblock = async (blockedUserId: string) => {
    if (!meId || busyId) {
      return;
    }
    setBusyId(blockedUserId);
    try {
      await unblockUser(meId, blockedUserId);
      setBlockedUsers(current => current.filter(user => user.userId !== blockedUserId));
      setError(null);
      setNotice('User unblocked');
    } catch (err) {
      setNotice(null);
      setError(err instanceof Error ? err.message : 'Failed to unblock user');
    } finally {
      setBusyId(null);
    }
  };

  const resetToLogin = () => navigation.reset({index: 0, routes: [{name: 'Login'}]});

  const handleLogout = async () => {
    await clearAccessToken();
    resetToLogin();
  };

  const handleDeleteAccount = () => {
    Alert.alert('Delete account', 'This permanently requests deletion of your account. Continue?', [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteMyAccount();
            await clearAccessToken();
            resetToLogin();
          } catch (err) {
            setNotice(null);
            setError(err instanceof Error ? err.message : 'Failed to delete account');
          }
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.screen}>
        <Header title="Settings & Safety" onBack={() => navigation.goBack()} />
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Header title="Settings & Safety" onBack={() => navigation.goBack()} />
      <Screen>
        {error && <Text accessibilityRole="alert" style={[styles.inputLabel, {color: Colors.error}]}>{error}</Text>}
        {notice && <Text style={[styles.inputLabel, {color: Colors.success}]}>{notice}</Text>}
        <Text style={styles.settingsSectionLabel}>Privacy & Calls</Text>
        <View style={styles.settingsDetailRow}>
          <View style={{flex: 1, paddingRight: 12}}>
            <Text style={styles.settingsRowText}>Hide photos on this device</Text>
            <Text style={styles.settingsDetailText}>
              Shows initials instead of every profile photo in this app. Saved on this device only.
            </Text>
          </View>
          <Switch
            accessibilityLabel="Hide photos on this device"
            value={hidePhotos}
            onValueChange={value => {
              setHidePhotos(value).catch(() => setError('Could not save this setting'));
            }}
            trackColor={{false: Colors.surfaceHigh, true: Colors.primary}}
          />
        </View>
        {settings && (
          <>
            <OptionRow
              label="Who can see my photo"
              value={settings.photoVisibility}
              options={[['EVERYONE', 'Everyone'], ['CONTACTS', 'Contacts'], ['NOBODY', 'Nobody']]}
              disabled={savingSettings}
              onChange={value => changeSetting({photoVisibility: value as PrivacySettings['photoVisibility']})}
            />
            <OptionRow
              label="Profile visibility"
              value={settings.profileVisibility}
              options={[['PUBLIC', 'Public'], ['MATCHES_ONLY', 'Matches'], ['HIDDEN', 'Hidden']]}
              disabled={savingSettings}
              onChange={value => changeSetting({profileVisibility: value as PrivacySettings['profileVisibility']})}
            />
            <OptionRow
              label="Who can message me"
              value={settings.messagePermission}
              options={[['EVERYONE', 'Everyone'], ['CONTACTS', 'Contacts'], ['NOBODY', 'Nobody']]}
              disabled={savingSettings}
              onChange={value => changeSetting({messagePermission: value as PrivacySettings['messagePermission']})}
            />
            <ToggleRow label="Show online status" value={settings.showOnlineStatus} disabled={savingSettings} onChange={value => changeSetting({showOnlineStatus: value})} />
            <Text style={styles.settingsSectionLabel}>Notifications</Text>
            <ToggleRow label="New messages" value={settings.pushNewMessagesEnabled} disabled={savingSettings} onChange={value => changeSetting({pushNewMessagesEnabled: value})} />
            <ToggleRow label="Incoming calls" value={settings.pushIncomingCallsEnabled} disabled={savingSettings} onChange={value => changeSetting({pushIncomingCallsEnabled: value})} />
            <ToggleRow label="Payout updates" value={settings.pushPayoutUpdatesEnabled} disabled={savingSettings} onChange={value => changeSetting({pushPayoutUpdatesEnabled: value})} />
          </>
        )}
        <Text style={styles.settingsSectionLabel}>Safety & Moderation</Text>
        <View style={styles.settingsDetailRow}>
          <View style={{flex: 1}}>
            <Text style={styles.settingsRowText}>Block List</Text>
            <Text style={styles.settingsDetailText}>{blockedUsers.length} blocked user{blockedUsers.length !== 1 ? 's' : ''}</Text>
          </View>
        </View>
        {blockedUsers.map(user => (
          <View key={user.userId} style={styles.earningsRow}>
            <Text style={styles.earningsName} numberOfLines={1}>{user.nickname}</Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={`Unblock ${user.nickname}`}
              disabled={busyId === user.userId}
              hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}
              onPress={() => handleUnblock(user.userId)}>
              <Text style={[styles.settingsDetailText, {color: Colors.secondary}]}>{busyId === user.userId ? 'Unblocking…' : 'Unblock'}</Text>
            </TouchableOpacity>
          </View>
        ))}
        <Text style={styles.settingsSectionLabel}>Account</Text>
        <TouchableOpacity accessibilityRole="button" style={styles.settingsDetailRow} onPress={handleLogout}>
          <Text style={styles.settingsRowText}>Log Out</Text>
        </TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" style={styles.settingsDetailRow} onPress={handleDeleteAccount}>
          <Text style={[styles.settingsRowText, {color: Colors.error}]}>Delete Account</Text>
        </TouchableOpacity>
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create(withFonts({
  screen: {flex: 1, backgroundColor: Colors.background},
  screenInner: {flex: 1, width: '100%', alignSelf: 'center'},
  galleryContent: {flex: 1, width: '100%', alignSelf: 'center', paddingTop: 24},
  galleryEyebrow: {color: Colors.secondary, fontSize: 11, fontWeight: '800', letterSpacing: 1},
  galleryTitle: {marginTop: 6, color: Colors.textPrimary, fontSize: 28, fontWeight: '800'},
  gallerySubtitle: {marginTop: 5, marginBottom: 14, color: Colors.textSecondary, fontSize: 13, lineHeight: 19},
  galleryList: {paddingBottom: 24},
  galleryGroup: {marginTop: 16, marginBottom: 6, color: Colors.secondary, fontSize: 12, fontWeight: '800'},
  galleryRow: {minHeight: 48, borderBottomWidth: 1, borderBottomColor: Colors.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  galleryRowTitle: {color: Colors.textPrimary, fontSize: 14, fontWeight: '600'},
  galleryChevron: {color: Colors.textMuted, fontSize: 22},
  loginTop: {alignItems: 'center', paddingTop: 24, gap: 10},
  brandMark: {width: 64, height: 64, borderRadius: 32, borderWidth: 2, borderColor: Colors.secondary, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surfaceLow},
  brandMarkText: {color: Colors.secondary, fontSize: 38, fontWeight: '800'},
  livePill: {minHeight: 30, borderRadius: 15, backgroundColor: Colors.surfaceHigh, borderWidth: 1, borderColor: Colors.border, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 12},
  liveDot: {width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.success},
  livePillText: {color: Colors.secondary, fontSize: 12, fontWeight: '700'},
  brandTitle: {color: Colors.textPrimary, fontSize: 30, fontWeight: '800'},
  brandSubtitle: {maxWidth: 290, textAlign: 'center', color: Colors.textSecondary, fontSize: 14, lineHeight: 21},
  loginCard: {marginTop: 24, borderRadius: 24, backgroundColor: Colors.surfaceLow, borderWidth: 1, borderColor: Colors.border, padding: 20, gap: 14},
  cardTitle: {color: Colors.textPrimary, fontSize: 20, fontWeight: '800'},
  cardSubtitle: {color: Colors.textSecondary, fontSize: 13, lineHeight: 18},
  inputLabel: {color: Colors.textSecondary, fontSize: 12, fontWeight: '700', marginBottom: 6},
  phoneRow: {flexDirection: 'row', gap: 8},
  countryCode: {height: 52, minWidth: 68, borderRadius: 16, backgroundColor: Colors.surfaceHigh, borderWidth: 1, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center'},
  countryCodeText: {color: Colors.textPrimary, fontSize: 14, fontWeight: '800'},
  phoneInput: {flex: 1, height: 52, borderRadius: 16, backgroundColor: Colors.surfaceHigh, borderWidth: 1, borderColor: Colors.border, color: Colors.textPrimary, paddingHorizontal: 14, fontSize: 15},
  otpRow: {flexDirection: 'row', gap: 8},
  otpInput: {flex: 1, minHeight: 52, maxWidth: 70, borderRadius: 12, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.secondary, color: Colors.textPrimary, textAlign: 'center', fontSize: 18, fontWeight: '800'},
  authError: {color: Colors.error, fontSize: 12, lineHeight: 18},
  textLinkButton: {alignSelf: 'center', paddingVertical: 8},
  textLink: {color: Colors.secondary, fontSize: 13, fontWeight: '700'},
  privacyNote: {flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 16, backgroundColor: Colors.surfaceHigh, borderWidth: 1, borderColor: Colors.border, padding: 10},
  privacyIcon: {color: Colors.accent, fontSize: 16, fontWeight: '800'},
  privacyText: {flex: 1, color: Colors.textSecondary, fontSize: 12, lineHeight: 17},
  divider: {flexDirection: 'row', alignItems: 'center', gap: 10},
  dividerLine: {height: 1, flex: 1, backgroundColor: Colors.border},
  dividerText: {color: Colors.textMuted, fontSize: 12},
  googleButton: {height: 48, borderRadius: 24, backgroundColor: Colors.surfaceHigh, borderWidth: 1, borderColor: Colors.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10},
  googleIcon: {color: Colors.secondary, fontSize: 18, fontWeight: '900'},
  googleText: {color: Colors.textPrimary, fontSize: 14, fontWeight: '700'},
  footerTrust: {marginTop: 18, textAlign: 'center', color: Colors.textSecondary, fontSize: 12},
  footerTerms: {marginTop: 4, textAlign: 'center', color: Colors.textMuted, fontSize: 11},
  exploreHeader: {height: 72, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: Colors.border},
  headerBrand: {flexDirection: 'row', alignItems: 'center', gap: 8},
  brandMarkSmall: {width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: Colors.secondary, alignItems: 'center', justifyContent: 'center'},
  brandMarkSmallText: {color: Colors.secondary, fontSize: 24, fontWeight: '900'},
  headerGreeting: {color: Colors.textSecondary, fontSize: 11},
  headerTitle: {color: Colors.textPrimary, fontSize: 20, fontWeight: '800'},
  headerActions: {flexDirection: 'row', alignItems: 'center', gap: 8},
  headerIcon: {width: 38, height: 38, borderRadius: 19, backgroundColor: Colors.surfaceHigh, borderWidth: 1, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center'},
  headerIconText: {color: Colors.secondary, fontSize: 15, fontWeight: '800'},
  walletBar: {marginHorizontal: 16, height: 48, marginVertical: 8, borderRadius: 24, backgroundColor: Colors.surfaceLow, borderWidth: 1, borderColor: Colors.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 10},
  walletLeft: {flexDirection: 'row', alignItems: 'center', gap: 8},
  walletSymbol: {color: Colors.accent, fontSize: 16, fontWeight: '800'},
  walletLabel: {color: Colors.textSecondary, fontSize: 12},
  walletAmount: {color: Colors.textPrimary, fontSize: 13, fontWeight: '800'},
  rechargeButton: {height: 32, borderRadius: 16, backgroundColor: Colors.accent, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12},
  rechargeText: {color: Colors.onAccent, fontSize: 12, fontWeight: '800'},
  matchHero: {marginTop: 8, minHeight: 224, borderRadius: 24, backgroundColor: Colors.primary, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden'},
  heroGradient: {...StyleSheet.absoluteFillObject, flexDirection: 'row'},
  heroContent: {padding: 16, gap: 12},
  heroTop: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  demoPill: {minHeight: 28, borderRadius: 14, backgroundColor: Colors.surfaceLowest, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10},
  demoText: {color: Colors.textPrimary, fontSize: 11, fontWeight: '700'},
  waveText: {color: Colors.secondary, fontSize: 18},
  heroTitle: {color: Colors.onPrimary, fontSize: 24, fontWeight: '800'},
  heroSubtitle: {color: Colors.onPrimary, fontSize: 14, lineHeight: 20},
  heroButton: {backgroundColor: Colors.surfaceLowest, minHeight: 48},
  heroNote: {color: Colors.onPrimary, fontSize: 11, lineHeight: 16},
  sectionHeader: {marginTop: 20, marginBottom: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  sectionTitle: {color: Colors.textPrimary, fontSize: 16, fontWeight: '800'},
  sectionMeta: {color: Colors.secondary, fontSize: 11, fontWeight: '700'},
  onlineRow: {gap: 14, paddingRight: 16},
  onlinePerson: {width: 64, alignItems: 'center', gap: 6},
  onlineName: {color: Colors.textPrimary, fontSize: 12, fontWeight: '700'},
  categoryRow: {gap: 8, paddingRight: 16, paddingVertical: 2},
  categoryChip: {minHeight: 36, borderRadius: 18, backgroundColor: Colors.surfaceHigh, borderWidth: 1, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14},
  categoryChipActive: {backgroundColor: Colors.primary, borderColor: Colors.primary},
  categoryText: {color: Colors.textSecondary, fontSize: 12, fontWeight: '700'},
  categoryTextActive: {color: Colors.onPrimary},
  personGrid: {gap: 12, flexWrap: 'wrap'},
  personCard: {minWidth: 250, flexGrow: 1, borderRadius: 24, backgroundColor: Colors.surfaceLow, borderWidth: 1, borderColor: Colors.border, padding: 16, gap: 12},
  personCardTop: {flexDirection: 'row', alignItems: 'center', gap: 10},
  personInfo: {flex: 1},
  personName: {flex: 1, color: Colors.textPrimary, fontSize: 14, fontWeight: '800'},
  ratingRow: {marginTop: 4, flexDirection: 'row', alignItems: 'center', gap: 4},
  ratingStar: {color: Colors.accent, fontSize: 13},
  ratingValue: {color: Colors.textPrimary, fontSize: 11, fontWeight: '700'},
  reviewCount: {color: Colors.textSecondary, fontSize: 10},
  ratePill: {borderRadius: 12, backgroundColor: Colors.surfaceHigh, color: Colors.accent, paddingHorizontal: 8, paddingVertical: 5, overflow: 'hidden', fontSize: 11, fontWeight: '800'},
  freePill: {backgroundColor: Colors.successContainer, color: Colors.onSuccessContainer},
  personMeta: {marginTop: 5, color: Colors.textSecondary, fontSize: 12},
  personBio: {color: Colors.textSecondary, fontSize: 12, lineHeight: 18},
  personCardBottom: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8},
  personTags: {flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 5},
  personTag: {overflow: 'hidden', borderRadius: 12, backgroundColor: Colors.surfaceHigh, color: Colors.textSecondary, paddingHorizontal: 8, paddingVertical: 5, fontSize: 10, fontWeight: '600'},
  personCallButton: {flexDirection: 'row', minHeight: 36, borderRadius: 18, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14},
  personCallText: {color: Colors.onPrimary, fontSize: 12, fontWeight: '800'},
  bottomNav: {height: 72, flexDirection: 'row', borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: Colors.surfaceLow, paddingBottom: 6},
  bottomNavItem: {flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3},
  bottomNavIcon: {width: 34, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center'},
  bottomNavIconActive: {backgroundColor: Colors.secondaryContainer},
  bottomNavSymbol: {color: Colors.textMuted, fontSize: 18, fontWeight: '900'},
  bottomNavSymbolActive: {color: Colors.secondary},
  bottomNavText: {color: Colors.textMuted, fontSize: 11},
  bottomNavTextActive: {color: Colors.secondary, fontWeight: '800'},
  walletCompact: {color: Colors.accent, fontSize: 12, fontWeight: '800'},
  balanceCard: {marginTop: 12, minHeight: 108, borderRadius: 20, backgroundColor: Colors.surfaceLow, borderWidth: 1, borderColor: Colors.border, padding: 16, justifyContent: 'center'},
  balanceLabel: {color: Colors.textSecondary, fontSize: 12},
  balanceAmount: {marginTop: 4, color: Colors.textPrimary, fontSize: 28, fontWeight: '800'},
  sectionTitleBlock: {marginTop: 18, marginBottom: 8, color: Colors.textPrimary, fontSize: 16, fontWeight: '800'},
  rechargeGrid: {flexDirection: 'row', flexWrap: 'wrap', gap: 10},
  rechargePackage: {minWidth: 92, flexGrow: 1, height: 68, borderRadius: 16, backgroundColor: Colors.surfaceLow, borderWidth: 1, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center'},
  rechargePackageActive: {borderColor: Colors.secondary, backgroundColor: Colors.secondaryContainer},
  rechargePackageText: {color: Colors.textPrimary, fontSize: 14, fontWeight: '800'},
  rechargePackageTextActive: {color: Colors.secondary},
  methodCard: {minHeight: 64, borderRadius: 16, backgroundColor: Colors.surfaceLow, borderWidth: 1, borderColor: Colors.border, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, marginBottom: 8},
  methodCardActive: {borderColor: Colors.secondary},
  radioOuter: {width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: Colors.secondary, alignItems: 'center', justifyContent: 'center'},
  radioInner: {width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.secondary},
  methodTitle: {color: Colors.textPrimary, fontSize: 14, fontWeight: '700'},
  methodSubtitle: {marginTop: 3, color: Colors.textSecondary, fontSize: 11},
  chatRow: {minHeight: 78, borderBottomWidth: 1, borderBottomColor: Colors.border, flexDirection: 'row', alignItems: 'center', gap: 10},
  chatInfo: {flex: 1},
  chatNameRow: {flexDirection: 'row', justifyContent: 'space-between'},
  chatName: {color: Colors.textPrimary, fontSize: 14, fontWeight: '800'},
  chatTime: {color: Colors.textMuted, fontSize: 11},
  chatPreviewRow: {marginTop: 6, flexDirection: 'row', justifyContent: 'space-between', gap: 8},
  chatPreview: {flex: 1, color: Colors.textSecondary, fontSize: 12},
  chatRate: {color: Colors.secondary, fontSize: 11, fontWeight: '700'},
  chatRateFree: {color: Colors.success},
  unreadBadge: {position: 'absolute', right: 0, bottom: 12, width: 18, height: 18, borderRadius: 9, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center'},
  unreadText: {color: Colors.onPrimary, fontSize: 10, fontWeight: '800'},
  chatMessages: {flex: 1, padding: 16, width: '100%', maxWidth: 720, alignSelf: 'center'},
  chatDate: {alignSelf: 'center', color: Colors.textMuted, fontSize: 11, marginBottom: 12},
  messageBubble: {maxWidth: '82%', borderRadius: 16, padding: 12, marginBottom: 10},
  messageIncoming: {alignSelf: 'flex-start', backgroundColor: Colors.surfaceLow, borderBottomLeftRadius: 4},
  messageOutgoing: {alignSelf: 'flex-end', backgroundColor: Colors.primary, borderBottomRightRadius: 4},
  messageText: {color: Colors.textPrimary, fontSize: 13, lineHeight: 19},
  messageTime: {marginTop: 5, color: Colors.textSecondary, fontSize: 9, alignSelf: 'flex-end'},
  voiceMessage: {alignSelf: 'flex-start', width: 220, height: 58, borderRadius: 16, backgroundColor: Colors.surfaceHigh, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 8},
  voicePlay: {color: Colors.secondary, fontSize: 16},
  waveBars: {flex: 1},
  waveBarsText: {color: Colors.secondary, fontSize: 18},
  voiceDuration: {color: Colors.textSecondary, fontSize: 11},
  chatInputRow: {minHeight: 68, borderTopWidth: 1, borderTopColor: Colors.border, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingBottom: 8},
  attachButton: {width: 38, height: 38, borderRadius: 19, backgroundColor: Colors.surfaceHigh, alignItems: 'center', justifyContent: 'center'},
  attachText: {color: Colors.textPrimary, fontSize: 22},
  chatInput: {flex: 1, height: 44, borderRadius: 22, backgroundColor: Colors.surfaceLow, borderWidth: 1, borderColor: Colors.border, color: Colors.textPrimary, paddingHorizontal: 14},
  sendButton: {width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center'},
  sendText: {color: Colors.onPrimary, fontSize: 16},
  personProfileHero: {alignItems: 'center', paddingTop: 18},
  profileAvatarRing: {width: 120, height: 120, borderRadius: 60, borderWidth: 2, borderColor: Colors.secondary, alignItems: 'center', justifyContent: 'center'},
  personProfileName: {marginTop: 12, color: Colors.textPrimary, fontSize: 22, fontWeight: '800'},
  verifiedText: {marginTop: 4, color: Colors.secondary, fontSize: 12, fontWeight: '700'},
  personProfileMeta: {marginTop: 5, color: Colors.textSecondary, fontSize: 12},
  profileStats: {marginTop: 16, minHeight: 76, borderRadius: 16, backgroundColor: Colors.surfaceLow, borderWidth: 1, borderColor: Colors.border, flexDirection: 'row'},
  profileStat: {flex: 1, alignItems: 'center', justifyContent: 'center', borderRightWidth: 1, borderRightColor: Colors.border},
  profileStatValue: {color: Colors.textPrimary, fontSize: 16, fontWeight: '800'},
  profileStatLabel: {marginTop: 4, color: Colors.textMuted, fontSize: 11},
  aboutText: {color: Colors.textSecondary, fontSize: 13, lineHeight: 20},
  chipWrap: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  reviewCard: {borderRadius: 14, backgroundColor: Colors.surfaceLow, borderWidth: 1, borderColor: Colors.border, padding: 12, marginBottom: 8},
  reviewStars: {color: Colors.accent, fontSize: 12},
  reviewText: {marginTop: 5, color: Colors.textSecondary, fontSize: 12},
  profileCallBar: {minHeight: 76, borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: Colors.surface, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 16, paddingVertical: 10},
  profileRate: {color: Colors.accent, fontSize: 14, fontWeight: '800'},
  profileWallet: {marginTop: 3, color: Colors.textMuted, fontSize: 10},
  myProfileHero: {marginTop: 12, borderRadius: 20, backgroundColor: Colors.surfaceLow, borderWidth: 1, borderColor: Colors.border, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14},
  myProfileName: {color: Colors.textPrimary, fontSize: 18, fontWeight: '800'},
  myProfileMeta: {marginTop: 4, color: Colors.textSecondary, fontSize: 12},
  profileWalletCard: {marginTop: 12, minHeight: 82, borderRadius: 16, backgroundColor: Colors.surfaceLow, borderWidth: 1, borderColor: Colors.border, padding: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  profileWalletLabel: {color: Colors.textSecondary, fontSize: 12},
  profileWalletAmount: {marginTop: 4, color: Colors.textPrimary, fontSize: 22, fontWeight: '800'},
  profileRecharge: {color: Colors.secondary, fontSize: 12, fontWeight: '800'},
  settingsRow: {minHeight: 58, borderBottomWidth: 1, borderBottomColor: Colors.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  settingsRowText: {color: Colors.textPrimary, fontSize: 14, fontWeight: '700'},
  settingsChevron: {color: Colors.textMuted, fontSize: 24},
  editAvatarWrap: {alignItems: 'center', paddingVertical: 18},
  editAvatarButton: {marginTop: 8},
  editAvatarText: {color: Colors.secondary, fontSize: 12, fontWeight: '700'},
  formInput: {minHeight: 52, borderRadius: 16, backgroundColor: Colors.surfaceLow, borderWidth: 1, borderColor: Colors.border, color: Colors.textPrimary, paddingHorizontal: 14, marginBottom: 12},
  formTextarea: {minHeight: 96, textAlignVertical: 'top', paddingTop: 12},
  matchingScreen: {flex: 1, backgroundColor: Colors.background, paddingHorizontal: 16, paddingVertical: 24},
  matchingHeader: {height: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  matchingTitle: {color: Colors.textPrimary, fontSize: 18, fontWeight: '800'},
  matchingCenter: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  matchingOrbit: {width: 180, height: 180, borderRadius: 90, borderWidth: 2, borderColor: Colors.secondaryContainer, alignItems: 'center', justifyContent: 'center'},
  matchingCore: {width: 118, height: 118, borderRadius: 59, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center'},
  matchingWave: {color: Colors.onPrimary, fontSize: 52},
  matchingHeadline: {marginTop: 24, color: Colors.textPrimary, fontSize: 22, fontWeight: '800'},
  matchingSubtitle: {marginTop: 8, color: Colors.textSecondary, fontSize: 13},
  matchingTimer: {marginTop: 12, color: Colors.secondary, fontSize: 14, fontWeight: '800'},
  cancelMatch: {backgroundColor: Colors.surfaceHigh, marginBottom: 8},
  callScreen: {flex: 1, backgroundColor: Colors.surface, paddingHorizontal: 24, paddingTop: 24, paddingBottom: 20},
  callInner: {width: '100%', flex: 1, alignSelf: 'center', justifyContent: 'space-between'},
  callTop: {alignItems: 'center', gap: 8},
  callStatus: {color: Colors.secondary, fontSize: 13, fontWeight: '800'},
  callRates: {flexDirection: 'row', gap: 6},
  callRate: {color: Colors.accent, fontSize: 11, fontWeight: '800'},
  callWallet: {color: Colors.textSecondary, fontSize: 11},
  callCenter: {alignItems: 'center', justifyContent: 'center'},
  callAvatarRing: {width: 136, height: 136, borderRadius: 68, borderWidth: 3, borderColor: Colors.primary, alignItems: 'center', justifyContent: 'center'},
  callName: {marginTop: 16, color: Colors.textPrimary, fontSize: 22, fontWeight: '800', textAlign: 'center'},
  callMeta: {marginTop: 6, color: Colors.textSecondary, fontSize: 12},
  callControls: {flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-evenly', paddingBottom: 8},
  incomingTop: {alignItems: 'center', gap: 6},
  incomingLabel: {color: Colors.textPrimary, fontSize: 13, fontWeight: '800'},
  incomingActions: {flexDirection: 'row', justifyContent: 'space-around', paddingBottom: 12},
  activeCallScreen: {flex: 1, backgroundColor: Colors.surfaceLowest, paddingHorizontal: 24, paddingTop: 24, paddingBottom: 20},
  activeCallHeader: {flexDirection: 'row', justifyContent: 'space-between'},
  connectedPill: {minHeight: 30, borderRadius: 15, backgroundColor: Colors.successContainer, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10},
  connectedText: {color: Colors.onSuccessContainer, fontSize: 11, fontWeight: '800', flexShrink: 0},
  safetyPill: {height: 30, borderRadius: 15, backgroundColor: Colors.surfaceHigh, borderWidth: 1, borderColor: Colors.border, justifyContent: 'center', paddingHorizontal: 10},
  safetyText: {color: Colors.textSecondary, fontSize: 11, fontWeight: '700'},
  callTimer: {marginTop: 8, color: Colors.secondary, fontSize: 28, fontWeight: '800'},
  waveTextLarge: {marginVertical: 14, color: Colors.secondary, fontSize: 22},
  callStats: {width: '100%', minHeight: 72, borderRadius: 16, backgroundColor: Colors.surfaceLow, borderWidth: 1, borderColor: Colors.border, flexDirection: 'row'},
  callStat: {flex: 1, alignItems: 'center', justifyContent: 'center', borderRightWidth: 1, borderRightColor: Colors.border},
  callStatLabel: {color: Colors.textSecondary, fontSize: 11},
  callStatValue: {marginTop: 4, color: Colors.textPrimary, fontSize: 12, fontWeight: '800'},
  callStatValueAmber: {marginTop: 4, color: Colors.accent, fontSize: 12, fontWeight: '800'},
  callStatValueCyan: {marginTop: 4, color: Colors.secondary, fontSize: 12, fontWeight: '800'},
  recentRow: {minHeight: 82, borderBottomWidth: 1, borderBottomColor: Colors.border, flexDirection: 'row', alignItems: 'center', gap: 10},
  recentInfo: {flex: 1},
  recentName: {color: Colors.textPrimary, fontSize: 14, fontWeight: '800'},
  recentMissed: {color: Colors.error},
  recentStatus: {marginTop: 3, color: Colors.textSecondary, fontSize: 11},
  recentTime: {marginTop: 2, color: Colors.textMuted, fontSize: 10},
  recentAmount: {color: Colors.textSecondary, fontSize: 11, fontWeight: '700'},
  recentAmountFree: {color: Colors.success},
  createRoomCard: {marginTop: 12, borderRadius: 20, backgroundColor: Colors.primaryContainer, borderWidth: 1, borderColor: Colors.border, alignItems: 'center', padding: 16},
  createRoomIcon: {color: Colors.secondary, fontSize: 28},
  createRoomTitle: {marginVertical: 8, color: Colors.onPrimary, fontSize: 16, fontWeight: '800', textAlign: 'center'},
  createRoomButton: {width: '100%', backgroundColor: Colors.surfaceLowest},
  roomCard: {minHeight: 138, borderRadius: 20, backgroundColor: Colors.surfaceLow, borderWidth: 1, borderColor: Colors.border, padding: 14, marginBottom: 10},
  roomGrid: {flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 10},
  roomTop: {flexDirection: 'row', justifyContent: 'space-between'},
  roomTopicPill: {borderRadius: 12, backgroundColor: Colors.surfaceHigh, paddingHorizontal: 8, paddingVertical: 4},
  roomTopicText: {color: Colors.textPrimary, fontSize: 10, fontWeight: '700'},
  roomPrice: {color: Colors.accent, fontSize: 11, fontWeight: '800'},
  roomPriceFree: {color: Colors.success},
  roomTitle: {marginTop: 10, color: Colors.textPrimary, fontSize: 17, fontWeight: '800'},
  roomBottom: {marginTop: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  roomAvatars: {flexDirection: 'row', gap: 4},
  roomPeople: {color: Colors.textSecondary, fontSize: 11},
  liveCount: {color: Colors.success, fontSize: 12, fontWeight: '800'},
  roomBanner: {marginTop: 12, minHeight: 140, borderRadius: 20, backgroundColor: Colors.primaryContainer, padding: 16, justifyContent: 'space-between'},
  roomBannerTop: {flexDirection: 'row', justifyContent: 'space-between'},
  freeRoom: {color: Colors.success, fontSize: 11, fontWeight: '800'},
  roomBannerTitle: {color: Colors.onPrimary, fontSize: 22, fontWeight: '800'},
  stageGrid: {flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 16},
  stagePerson: {width: '22%', alignItems: 'center'},
  stageName: {marginTop: 5, color: Colors.textPrimary, fontSize: 11, fontWeight: '700'},
  hostBadge: {marginTop: 4, borderRadius: 8, backgroundColor: Colors.primary, paddingHorizontal: 6, paddingVertical: 2},
  hostBadgeText: {color: Colors.onPrimary, fontSize: 9, fontWeight: '800'},
  listenerRow: {flexDirection: 'row', gap: 8},
  moreListeners: {width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.surfaceHigh, alignItems: 'center', justifyContent: 'center'},
  moreListenersText: {color: Colors.textSecondary, fontSize: 11, fontWeight: '800'},
  roomControls: {minHeight: 82, borderTopWidth: 1, borderTopColor: Colors.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16},
  roomControl: {height: 44, borderRadius: 22, backgroundColor: Colors.surfaceHigh, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16},
  roomControlText: {color: Colors.textPrimary, fontSize: 12, fontWeight: '700'},
  hostHero: {marginTop: 12, minHeight: 120, borderRadius: 20, backgroundColor: Colors.primaryContainer, padding: 16, justifyContent: 'center'},
  hostHeroTitle: {color: Colors.onPrimary, fontSize: 20, fontWeight: '800'},
  hostHeroText: {marginTop: 8, color: Colors.onPrimary, fontSize: 13, lineHeight: 19},
  rateOptions: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  rateOption: {height: 44, minWidth: 72, borderRadius: 22, backgroundColor: Colors.surfaceLow, borderWidth: 1, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12},
  rateOptionActive: {backgroundColor: Colors.accent, borderColor: Colors.accent},
  rateOptionText: {color: Colors.textPrimary, fontSize: 12, fontWeight: '800'},
  rateOptionTextActive: {color: Colors.onAccent},
  hostStatusCard: {marginTop: 12, borderRadius: 18, backgroundColor: Colors.surfaceLow, borderWidth: 1, borderColor: Colors.border, padding: 14},
  hostStatusRow: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  hostStatusTitle: {color: Colors.textPrimary, fontSize: 15, fontWeight: '800'},
  hostStatusText: {marginTop: 4, color: Colors.textSecondary, fontSize: 11},
  toggle: {width: 48, height: 28, borderRadius: 14, backgroundColor: Colors.surfaceHigh, padding: 3, justifyContent: 'center'},
  toggleActive: {backgroundColor: Colors.primary},
  toggleKnob: {width: 22, height: 22, borderRadius: 11, backgroundColor: Colors.textMuted},
  toggleKnobActive: {alignSelf: 'flex-end', backgroundColor: Colors.onPrimary},
  currentRateRow: {marginTop: 12, borderTopWidth: 1, borderTopColor: Colors.border, paddingTop: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  currentRate: {marginTop: 3, color: Colors.secondary, fontSize: 16, fontWeight: '800'},
  hostMetricGrid: {marginTop: 12, flexDirection: 'row', gap: 10},
  hostMetric: {flex: 1, minHeight: 110, borderRadius: 18, backgroundColor: Colors.surfaceLow, borderWidth: 1, borderColor: Colors.border, padding: 14, justifyContent: 'center'},
  hostMetricLabel: {color: Colors.textSecondary, fontSize: 11},
  hostMetricAmber: {marginTop: 5, color: Colors.accent, fontSize: 22, fontWeight: '800'},
  hostMetricValue: {marginTop: 5, color: Colors.textPrimary, fontSize: 22, fontWeight: '800'},
  hostMetricText: {marginTop: 5, color: Colors.success, fontSize: 10},
  availableCard: {marginTop: 12, minHeight: 82, borderRadius: 18, backgroundColor: Colors.surfaceLow, borderWidth: 1, borderColor: Colors.border, padding: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  availableAmount: {marginTop: 4, color: Colors.textPrimary, fontSize: 18, fontWeight: '800'},
  availableActions: {flexDirection: 'row', gap: 6},
  earningsRow: {minHeight: 52, borderBottomWidth: 1, borderBottomColor: Colors.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  earningsName: {color: Colors.textPrimary, fontSize: 13, fontWeight: '700'},
  earningsAmount: {color: Colors.success, fontSize: 13, fontWeight: '800'},
  earningsHero: {marginTop: 12, minHeight: 140, borderRadius: 20, backgroundColor: Colors.surfaceLow, borderWidth: 1, borderColor: Colors.border, padding: 16, justifyContent: 'center'},
  earningsHeroLabel: {color: Colors.textSecondary, fontSize: 12},
  earningsHeroAmount: {marginTop: 5, color: Colors.textPrimary, fontSize: 28, fontWeight: '800'},
  earningsHeroMeta: {marginTop: 6, color: Colors.success, fontSize: 11},
  periodTabs: {marginTop: 12, flexDirection: 'row', gap: 8},
  earningsStats: {marginTop: 12, height: 82, borderRadius: 16, backgroundColor: Colors.surfaceLow, borderWidth: 1, borderColor: Colors.border, flexDirection: 'row'},
  earningsStat: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  earningsStatLabel: {color: Colors.textSecondary, fontSize: 11},
  earningsStatValue: {marginTop: 5, color: Colors.textPrimary, fontSize: 17, fontWeight: '800'},
  earningsHistoryRow: {minHeight: 58, borderBottomWidth: 1, borderBottomColor: Colors.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  earningsHistoryTime: {color: Colors.textPrimary, fontSize: 12, fontWeight: '700'},
  earningsHistoryDetail: {marginTop: 3, color: Colors.textMuted, fontSize: 10},
  earningsHistoryAmount: {color: Colors.success, fontSize: 12, fontWeight: '800'},
  withdrawInput: {height: 64, borderRadius: 16, backgroundColor: Colors.surfaceLow, borderWidth: 1, borderColor: Colors.border, color: Colors.textPrimary, paddingHorizontal: 14, fontSize: 22, fontWeight: '800'},
  withdrawChips: {marginTop: 10, flexDirection: 'row', gap: 8},
  withdrawSummary: {marginTop: 12, borderRadius: 16, backgroundColor: Colors.surfaceLow, borderWidth: 1, borderColor: Colors.border, padding: 14},
  summaryRow: {minHeight: 34, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  summaryLabel: {color: Colors.textSecondary, fontSize: 12},
  summaryValue: {color: Colors.textPrimary, fontSize: 12, fontWeight: '800'},
  summarySuccess: {color: Colors.success, fontSize: 12, fontWeight: '800'},
  summaryAccent: {color: Colors.accent, fontSize: 14, fontWeight: '800'},
  settingsSectionLabel: {marginTop: 16, marginBottom: 4, color: Colors.textSecondary, fontSize: 12, fontWeight: '800'},
  settingsDetailRow: {minHeight: 68, borderBottomWidth: 1, borderBottomColor: Colors.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  settingsDetailText: {marginTop: 4, color: Colors.textMuted, fontSize: 11},
}));
