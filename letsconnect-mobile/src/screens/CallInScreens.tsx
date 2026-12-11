import React, {useEffect, useState} from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {StackNavigationProp} from '@react-navigation/stack';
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
  submitCallReview,
  getWalletBalance,
  getListenerProfile,
  applyAsHost,
  getListenerMe,
  updateListenerOnlineStatus,
  getPayouts,
  requestPayout,
  getBlockedUsers,
  getVoiceRooms,
  type Category,
  type DiscoverHost,
  type MeProfile,
  type CoinPackage,
  type CallHistoryItem,
  type WalletBalance,
} from '../api/client';
import {Colors} from '../theme/colors';
import {useResponsive} from '../theme/responsive';

type Nav = StackNavigationProp<RootStackParamList>;
type ScreenProps = {navigation: Nav};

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

const photos = {
  aarohi: 'https://lh3.googleusercontent.com/aida/ALJJyrApMG4j_2qP9bdOh151ghDYmDCGdZqoFFov7PbZjA41ekgdzNSj0-uTaJBjM76u1rOLvqP4Pr0CAlLR69Ags45D7HUL5TXe4q8RP1MzXdzBZnr4LRsvxkGb4QSY1QAQUd7BaecM2UfHKLS40DLZQtS0I96oF9Kk3bYubIj4ah0boBsINX06zvVN-hijVk_Yd3g58T2f35Z_SJg72Ntwzkw4YIjH7vXNy3X3oQEnyUmIsYrRQe04',
  ananya: 'https://lh3.googleusercontent.com/aida/ALJJyrAaUvC4u-lUrja0O6gubE2LSiuXJaGN248v9dG2ieILJbxJj3jFJeEOq70IOyt2ESTmnK17tyijM0ktdKvpjKZxBwqIN_Xv8JnmNbwafsa60nFPKkieAgBEXygwiOV1NMO18rRYQXXgGBvMVOEGcwL1zvVN-hijVk_Yd3g58T2f35Z_SJg72Ntwzkw4YIjH7vXNy3X3oQEnyUmIsYrRQe04',
  rohan: 'https://lh3.googleusercontent.com/aida/ALJJyrCRnUuo3aPuOTE1XG0cQR7bXuTKHjSWnLCLPXEH_DI7fpj96P0EYBYpYHAioDhS6FN915h2ATj8tr6wxJau_z1otH1QJQsmKCaznVB5fOZ87qGObIx9hu1zVuD6RfQG7RhGKcfuZcBESxff2NtbJZ-zqOWwy69PhaNA9qsJo-5vM75quVmzdd2afF4OL5o0A-CaEV_5SuNRvx-q_5l82h275RtBMgYJwS7EjsHPuLIlD0eHHqg',
  kavya: 'https://lh3.googleusercontent.com/aida/ALJJyrDZbK5iRcMxkgxhP9ITuJ83Xn2dubbxUSYhv_h4MlJSu9aVN5PlELNx63WkMhX40k1dgwQonWCQVG2ScG2SxyVjeJOAf0rRcnEv7-nz2OQjwNmdVkMN4h7KRojGdThNVMCyzAyMPJRPlmpYFEIn9Rg1tOnO8K1PeW96fcn-ytlOIe-aAGSvxFtE1qL65th8wKrNXlnznP-V24_LMWQYtinkZ-RpYtr0x5w',
  vikram: 'https://lh3.googleusercontent.com/aida/ALJJyrBvBLs6-VC1mKDbMlRvPL6qjAuFsUzGVFllGLUE1jBvFa-oE9QHqZzln3-ifvLt3-U6fVa16XkBF6d-eWc8aMdkvoU--RaaxIoLMDkYI5u4usdlkhiY9hcbO-1WDTU6Qp5ZqhhxmKuGEVYl_4tS0KeOApAluV1xlZYVx9Gdv0KHQVMSZ2Wa0FaLJh16YZ8vX0qTC3ZYRMG8ZbZuSuys-M9Y8aj1gkD9gVixP4yjHBJAoNb',
  priya: 'https://lh3.googleusercontent.com/aida/ALJJyrA6V1Zm_6JnwDUZ61DHNuKh3vybL5mriAAyjd1-2NyiBTL2XywAgUbg_zPb-mRHapzYjfK0XKmsx1-lg91Dx0Cv2qycRSAmpuxfJDMB8iXTnKpkTv38EDiDRenOrr-5u1mPbrNELzcZx7h-ewr4BYvQ-P4yYGC9Ifb6BtmpFsnvuHfWtrW0D-hraxZOWJ4OvvEszV8Two5NGWcaHRzEbhaUT7fgIXUq7hZljKp6NPGHnIhqqSM',
};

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
  const items: Array<{key: 'Explore' | 'Chats' | 'Rooms' | 'Profile'; label: string; symbol: string}> = [
    {key: 'Explore', label: 'Explore', symbol: '⌂'},
    {key: 'Chats', label: 'Chats', symbol: '◯'},
    {key: 'Rooms', label: 'Rooms', symbol: '◉'},
    {key: 'Profile', label: 'Profile', symbol: '●'},
  ];
  return (
    <View style={[styles.bottomNav, {maxWidth: contentWidth, width: '100%', alignSelf: 'center'}]}>
      {items.map(item => {
        const selected = item.key === active;
        const route = item.key === 'Explore' ? 'Explore' : item.key === 'Chats' ? 'Chats' : item.key === 'Rooms' ? 'VoiceRooms' : 'UserProfile';
        return (
          <TouchableOpacity
            key={item.key}
            accessibilityRole="tab"
            accessibilityState={{selected}}
            onPress={() => navigation.navigate(route as keyof RootStackParamList)}
            style={styles.bottomNavItem}>
            <View style={[styles.bottomNavIcon, selected && styles.bottomNavIconActive]}>
              <Text style={[styles.bottomNavSymbol, selected && styles.bottomNavSymbolActive]}>{item.symbol}</Text>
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
                  onPress={() => navigation.navigate(item.route)}
                  style={styles.galleryRow}>
                  <Text style={styles.galleryRowTitle}>{item.title}</Text>
                  <Text style={styles.galleryChevron}>›</Text>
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
                disabled={otp.length !== 6 || isSubmitting}
                onPress={handleVerifyOtp}
              />
              <TouchableOpacity onPress={() => setSent(false)} style={styles.textLinkButton}>
                <Text style={styles.textLink}>Change number</Text>
              </TouchableOpacity>
            </>
          )}
          <View style={styles.privacyNote}><Text style={styles.privacyIcon}>✓</Text><Text style={styles.privacyText}>Your number is never shared. You connect using an avatar.</Text></View>
          <View style={styles.divider}><View style={styles.dividerLine} /><Text style={styles.dividerText}>or</Text><View style={styles.dividerLine} /></View>
          <TouchableOpacity style={styles.googleButton}><Text style={styles.googleIcon}>G</Text><Text style={styles.googleText}>Continue with Google</Text></TouchableOpacity>
        </View>
        <Text style={styles.footerTrust}>18+ verified community • 24/7 safety moderation</Text>
        <Text style={styles.footerTerms}>By continuing, you agree to our Terms & Privacy Policy</Text>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const people = [
  {
    name: 'Ananya Sharma',
    age: 24,
    photo: photos.ananya,
    rate: '₹12/min',
    language: 'Hindi • English',
    rating: '4.9',
    reviews: 184,
    bio: 'Always up for late-night chai chats, indie music, and honest talks.',
    categories: ['Friendship', 'Late Night Talks'],
    matches: ['Friendship', 'Emotional Support', 'Late Night Talks'],
  },
  {
    name: 'Rohan Deshmukh',
    age: 27,
    photo: photos.rohan,
    rate: 'Free',
    language: 'Marathi • Hindi • English',
    rating: '4.8',
    reviews: 96,
    bio: 'Cricket, Bollywood memes, and chill evening conversations.',
    categories: ['Fun & Entertainment', 'General'],
    matches: ['Friendship', 'Fun & Entertainment', 'General Conversations'],
  },
  {
    name: 'Kavya Nair',
    age: 26,
    photo: photos.kavya,
    rate: '₹10/min',
    language: 'Malayalam • English • Hindi',
    rating: '4.9',
    reviews: 240,
    bio: 'Friendly listener for relationship stories, travel, and life updates.',
    categories: ['Relationship', 'Marriage Talks'],
    matches: ['Relationship', 'Marriage Talks', 'Emotional Support'],
  },
  {
    name: 'Vikram Malhotra',
    age: 28,
    photo: photos.vikram,
    rate: '₹15/min',
    language: 'Hindi • Punjabi • English',
    rating: '4.7',
    reviews: 112,
    bio: 'Always happy to talk about everyday life and new ideas.',
    categories: ['General', 'Friendship'],
    matches: ['General Conversations', 'Friendship', 'Relationship'],
  },
];

const exploreCategories = [
  'All',
  'Friendship',
  'Relationship',
  'Marriage Talks',
  'Emotional Support',
  'Late Night Talks',
  'Fun & Entertainment',
  'General Conversations',
];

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
          <TouchableOpacity onPress={() => navigation.navigate('Settings')} style={styles.headerIcon}><Text style={styles.headerIconText}>✓</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.navigate('UserProfile')}><Avatar uri={''} size={38} /></TouchableOpacity>
        </View>
      </View>
      <TouchableOpacity onPress={() => navigation.navigate('Wallet')} style={[styles.walletBar, {maxWidth: contentWidth - pagePadding * 2, width: '100%', alignSelf: 'center'}]}>
        <View style={styles.walletLeft}><Text style={styles.walletSymbol}>₹</Text><Text style={styles.walletLabel}>Wallet</Text><Text style={styles.walletAmount}>₹{wallet?.coinBalance?.toLocaleString() || '0'}</Text></View>
        <View style={styles.rechargeButton}><Text style={styles.rechargeText}>+ Recharge</Text></View>
      </TouchableOpacity>
      <Screen scroll>
        <View style={styles.matchHero}>
          <View style={styles.heroGradient} pointerEvents="none">
            {Array.from({length: 32}, (_, index) => {
              const midpoint = 0.5;
              const position = index / 31;
              const start = position < midpoint ? Colors.primary : Colors.tertiary;
              const end = position < midpoint ? Colors.tertiary : Colors.secondaryContainer;
              const amount = position < midpoint ? position / midpoint : (position - midpoint) / midpoint;
              const blend = (from: string, to: string) =>
                `#${[1, 3, 5]
                  .map(offset =>
                    Math.round(
                      parseInt(from.slice(offset, offset + 2), 16) * (1 - amount) +
                        parseInt(to.slice(offset, offset + 2), 16) * amount,
                    )
                      .toString(16)
                      .padStart(2, '0'),
                  )
                  .join('')}`;
              return <View key={index} style={{flex: 1, backgroundColor: blend(start, end)}} />;
            })}
          </View>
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
            <TouchableOpacity key={host.userId} onPress={() => navigation.navigate('PersonProfile')} style={styles.onlinePerson}>
              <Avatar uri={host.avatarUrl} size={58} online />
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
                  onPress={() => navigation.navigate('PersonProfile')}
                  style={styles.personCardTop}>
                  <Avatar uri={host.avatarUrl} size={56} online={host.isOnline} />
                  <View style={styles.personInfo}>
                    <Text numberOfLines={1} style={styles.personName}>{host.nickname}</Text>
                    <Text numberOfLines={1} style={styles.personMeta}>{host.languages.join(' • ')}</Text>
                    <View style={styles.ratingRow}>
                      <Text style={styles.ratingStar}>★</Text>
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
                    onPress={() => navigation.navigate('PersonProfile')}
                    style={styles.personCallButton}>
                    <Text style={styles.personCallText}>☎  Call</Text>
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
  const [method, setMethod] = useState('UPI');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchPackages = async () => {
      try {
        setLoading(true);
        const pkgs = await getCoinPackages();
        setPackages(pkgs);
        if (pkgs.length > 0) setSelectedPackage(pkgs[0]);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load packages');
      } finally {
        setLoading(false);
      }
    };
    fetchPackages();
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
      <Header title="Wallet & Recharge" onBack={() => navigation.goBack()} />
      <Screen>
        <View style={styles.balanceCard}><Text style={styles.balanceLabel}>Available Balance</Text><Text style={styles.balanceAmount}>₹0.00</Text></View>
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
          label={selectedPackage ? `Proceed to Pay ₹${selectedPackage.priceInInr.toLocaleString('en-IN')}` : 'Select a package'} 
          disabled={!selectedPackage}
          onPress={() => {
            if (selectedPackage) {
              // TODO: Integrate Razorpay checkout
            }
          }} 
        />
      </Screen>
    </View>
  );
}

export function ChatsScreen({navigation}: ScreenProps) {
  const conversations = [
    {name: 'Ananya Sharma', photo: photos.ananya, message: 'That sounds lovely. Tell me more!', time: '2m', unread: 2, rate: '₹12/min', online: true},
    {name: 'Rohan Verma', photo: photos.rohan, message: 'You have a great taste in music.', time: '18m', unread: 0, rate: 'Free', online: true},
    {name: 'Kavya Nair', photo: photos.kavya, message: 'Voice sent', time: '1h', unread: 0, rate: '₹10/min', online: false},
    {name: 'Priya Menon', photo: photos.priya, message: 'Good night, talk soon.', time: '3h', unread: 0, rate: 'Free', online: false},
  ];
  return (
    <View style={styles.screen}>
      <Header title="Chats" right={<TouchableOpacity onPress={() => navigation.navigate('Wallet')}><Text style={styles.walletCompact}>₹250</Text></TouchableOpacity>} />
      <Screen>
        <Text style={styles.sectionTitleBlock}>Online Friends</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.onlineRow}>
          {conversations.map(item => (
            <TouchableOpacity key={item.name} onPress={() => navigation.navigate('Chat')} style={styles.onlinePerson}>
              <Avatar uri={item.photo} size={58} online={item.online} />
              <Text style={styles.onlineName}>{item.name.split(' ')[0]}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <Text style={styles.sectionTitleBlock}>Messages</Text>
        {conversations.map(item => (
          <TouchableOpacity key={item.name} onPress={() => navigation.navigate('Chat')} style={styles.chatRow}>
            <Avatar uri={item.photo} size={52} online={item.online} />
            <View style={styles.chatInfo}>
              <View style={styles.chatNameRow}><Text style={styles.chatName}>{item.name}</Text><Text style={styles.chatTime}>{item.time}</Text></View>
              <View style={styles.chatPreviewRow}><Text numberOfLines={1} style={styles.chatPreview}>{item.message}</Text><Text style={[styles.chatRate, item.rate === 'Free' && styles.chatRateFree]}>{item.rate}</Text></View>
            </View>
            {item.unread > 0 && <View style={styles.unreadBadge}><Text style={styles.unreadText}>{item.unread}</Text></View>}
          </TouchableOpacity>
        ))}
      </Screen>
      <BottomNav navigation={navigation} active="Chats" />
    </View>
  );
}

export function ChatConversationScreen({navigation}: ScreenProps) {
  const [text, setText] = useState('');
  return (
    <View style={styles.screen}>
      <Header title="Ananya Sharma" subtitle="Online • ₹12/min" onBack={() => navigation.goBack()} />
      <View style={styles.chatMessages}>
        <Text style={styles.chatDate}>Today</Text>
        <View style={[styles.messageBubble, styles.messageIncoming]}><Text style={styles.messageText}>Hey Aarohi! How was your day?</Text><Text style={styles.messageTime}>10:32 PM</Text></View>
        <View style={[styles.messageBubble, styles.messageOutgoing]}><Text style={styles.messageText}>Pretty good! Just finished work. How about you?</Text><Text style={styles.messageTime}>10:33 PM ✓✓</Text></View>
        <TouchableOpacity onPress={() => navigation.navigate('OutgoingCall')} style={styles.voiceMessage}>
          <Text style={styles.voicePlay}>▶</Text><View style={styles.waveBars}><Text style={styles.waveBarsText}>▂▅▃▆▂▄▃</Text></View><Text style={styles.voiceDuration}>0:24</Text>
        </TouchableOpacity>
      </View>
      <View style={[styles.chatInputRow, {maxWidth: 720, width: '100%', alignSelf: 'center'}]}>
        <TouchableOpacity style={styles.attachButton}><Text style={styles.attachText}>+</Text></TouchableOpacity>
        <TextInput value={text} onChangeText={setText} placeholder="Type a message" placeholderTextColor={Colors.textMuted} style={styles.chatInput} />
        <TouchableOpacity onPress={() => navigation.navigate('OutgoingCall')} style={styles.sendButton}><Text style={styles.sendText}>▶</Text></TouchableOpacity>
      </View>
    </View>
  );
}

export function PersonProfileScreen({navigation}: ScreenProps) {
  const [profile, setProfile] = useState<DiscoverHost | null>(null);
  const [wallet, setWallet] = useState<WalletBalance | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        // TODO: Get actual userId from navigation params
        const prof = await getListenerProfile('00000000-0000-0000-0000-000000000001');
        setProfile(prof);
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

  if (!profile) {
    return (
      <View style={styles.screen}>
        <Header title="Profile" onBack={() => navigation.goBack()} />
        <Screen>
          {error && <Text style={{color: Colors.error}}>{error}</Text>}
          <Text style={{textAlign: 'center', marginTop: 24}}>Profile not found</Text>
        </Screen>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Header title="Profile" onBack={() => navigation.goBack()} right={<TouchableOpacity onPress={() => navigation.navigate('Settings')}><Text style={styles.headerIconText}>•••</Text></TouchableOpacity>} />
      <Screen>
        <View style={styles.personProfileHero}>
          <View style={styles.profileAvatarRing}><Avatar uri={profile.avatarUrl} size={112} online={profile.isOnline} /></View>
          <Text style={styles.personProfileName}>{profile.nickname}</Text>
          <Text style={styles.verifiedText}>✓ Verified Host</Text>
          <Text style={styles.personProfileMeta}>{profile.languages.join(' • ')}</Text>
        </View>
        <View style={styles.profileStats}>
          <View style={styles.profileStat}><Text style={styles.profileStatValue}>{profile.ratingAvg.toFixed(1)} ★</Text><Text style={styles.profileStatLabel}>Rating</Text></View>
          <View style={styles.profileStat}><Text style={styles.profileStatValue}>{profile.categories.length}</Text><Text style={styles.profileStatLabel}>Categories</Text></View>
          <View style={styles.profileStat}><Text style={styles.profileStatValue}>₹{profile.pricePerMinuteCoins}</Text><Text style={styles.profileStatLabel}>Per minute</Text></View>
        </View>
        <Text style={styles.sectionTitleBlock}>About</Text>
        <Text style={styles.aboutText}>{profile.bio || 'No bio available'}</Text>
        <Text style={styles.sectionTitleBlock}>Languages & Interests</Text>
        <View style={styles.chipWrap}>
          {profile.languages.map(lang => <Pill key={lang} label={lang} active />)}
          {profile.categories.slice(0, 2).map(cat => <Pill key={cat.id} label={cat.name} />)}
        </View>
        <Text style={styles.sectionTitleBlock}>Recent Reviews</Text>
        {[1, 2, 3].map(i => (
          <View key={i} style={styles.reviewCard}>
            <Text style={styles.reviewStars}>★★★★★</Text>
            <Text style={styles.reviewText}>Great conversation! Very kind and attentive listener.</Text>
          </View>
        ))}
      </Screen>
      <View style={styles.profileCallBar}>
        <View>
          <Text style={styles.profileRate}>₹{profile.pricePerMinuteCoins}/min</Text>
          <Text style={styles.profileWallet}>Wallet: ₹{wallet?.coinBalance.toFixed(0) || '0'} (~{wallet ? Math.floor(wallet.coinBalance / profile.pricePerMinuteCoins) : '0'}m)</Text>
        </View>
        <PrimaryButton label="Start Voice Call" onPress={() => navigation.navigate('OutgoingCall')} />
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
      <Header title="My Profile" right={<TouchableOpacity onPress={() => navigation.navigate('Settings')}><Text style={styles.headerIconText}>⚙</Text></TouchableOpacity>} />
      <Screen>
        {error && <Text style={{color: Colors.error, marginBottom: 12}}>{error}</Text>}
        {profile && (
          <>
            <View style={styles.myProfileHero}>
              <Avatar uri={profile.avatarUrl || photos.aarohi} size={88} online />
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
              <Text style={styles.profileRecharge}>Recharge →</Text>
            </TouchableOpacity>
          </>
        )}
        {[
          ['Edit Profile', 'EditProfile'],
          ['Recent Calls', 'RecentCalls'],
          ['Become a Host', 'BecomeHost'],
          ['Host Dashboard', 'HostDashboard'],
          ['Settings & Safety', 'Settings'],
        ].map(([label, route]) => (
          <TouchableOpacity key={label} onPress={() => navigation.navigate(route as keyof RootStackParamList)} style={styles.settingsRow}><Text style={styles.settingsRowText}>{label}</Text><Text style={styles.settingsChevron}>›</Text></TouchableOpacity>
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
  const [preferredLanguages, setPreferredLanguages] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState<MeProfile | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await getMe();
        setProfile(data);
        setNickname(data.nickname || '');
        setPreferredLanguages(data.preferredLanguages || []);
        setLoading(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load profile');
        setLoading(false);
      }
    })();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const { updateProfile } = await import('../api/client');
      await updateProfile({
        nickname,
        preferredLanguages,
      });
      setError(null);
      navigation.goBack();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile');
    } finally {
      setSaving(false);
    }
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
        {error && <Text style={[styles.inputLabel, {color: Colors.danger}]}>{error}</Text>}
        <View style={styles.editAvatarWrap}><Avatar uri={profile?.avatarUrl || photos.aarohi} size={96} /><TouchableOpacity style={styles.editAvatarButton}><Text style={styles.editAvatarText}>Change photo</Text></TouchableOpacity></View>
        <Text style={styles.inputLabel}>Display Name</Text>
        <TextInput value={nickname} onChangeText={setNickname} style={styles.formInput} editable={!saving} />
        <Text style={styles.sectionTitleBlock}>Languages You Speak</Text>
        <View style={styles.chipWrap}>
          {preferredLanguages.map(lang => (
            <Pill key={lang} label={lang} active onPress={() => setPreferredLanguages(preferredLanguages.filter(l => l !== lang))} />
          ))}
          <Pill label="+ Add language" />
        </View>
        <PrimaryButton label={saving ? 'Saving...' : 'Save Changes'} onPress={handleSave} disabled={saving} />
      </Screen>
    </View>
  );
}

export function RandomVoiceMatchingScreen({navigation}: ScreenProps) {
  const [seconds, setSeconds] = useState(12);
  useEffect(() => {
    const timer = setInterval(() => setSeconds(value => value > 0 ? value - 1 : 0), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <View style={styles.matchingScreen}>
      <View style={styles.matchingHeader}><Text style={styles.matchingTitle}>Random Match</Text><Text style={styles.walletCompact}>₹250</Text></View>
      <View style={styles.matchingCenter}>
        <View style={styles.matchingOrbit}><View style={styles.matchingCore}><Text style={styles.matchingWave}>~</Text></View></View>
        <Text style={styles.matchingHeadline}>Finding a friendly voice...</Text>
        <Text style={styles.matchingSubtitle}>Searching for people who share your interests</Text>
        <Text style={styles.matchingTimer}>{seconds}s</Text>
      </View>
      <PrimaryButton label="Cancel" onPress={() => navigation.goBack()} style={styles.cancelMatch} />
    </View>
  );
}

export function OutgoingCallScreen({navigation}: ScreenProps) {
  const {contentWidth} = useResponsive();
  return (
    <View style={styles.callScreen}>
      <View style={[styles.callInner, {maxWidth: Math.min(contentWidth, 520)}]}>
        <View style={styles.callTop}><Text style={styles.callStatus}>Calling...</Text><View style={styles.callRates}><Text style={styles.callRate}>₹12/min</Text><Text style={styles.callWallet}>• Wallet ₹250</Text></View></View>
        <View style={styles.callCenter}>
          <View style={styles.callAvatarRing}><Avatar uri={photos.ananya} size={128} border={false} /></View>
          <Text style={styles.callName}>Ananya Sharma</Text>
          <Text style={styles.callMeta}>Ringing securely</Text>
        </View>
        <View style={styles.callControls}><CircleButton label="Mute" symbol="M" /><CircleButton label="Speaker" symbol="S" /><CircleButton label="End" symbol="×" danger onPress={() => navigation.navigate('RecentCalls')} /></View>
      </View>
    </View>
  );
}

export function IncomingCallScreen({navigation}: ScreenProps) {
  const {contentWidth} = useResponsive();
  return (
    <View style={styles.callScreen}>
      <View style={[styles.callInner, {maxWidth: Math.min(contentWidth, 520)}]}>
        <View style={styles.incomingTop}><Text style={styles.incomingLabel}>Incoming voice call</Text><Text style={styles.callRate}>Free • No charge to answer</Text></View>
        <View style={styles.callCenter}>
          <View style={styles.callAvatarRing}><Avatar uri={photos.rohan} size={128} online /></View>
          <Text style={styles.callName}>Rohan Deshmukh, 27</Text>
          <Text style={styles.callMeta}>Hindi • English • Music</Text>
        </View>
        <View style={styles.incomingActions}><CircleButton label="Decline" symbol="×" danger onPress={() => navigation.goBack()} /><CircleButton label="Accept" symbol="✓" active onPress={() => navigation.replace('ActiveCall')} /></View>
      </View>
    </View>
  );
}

export function ActiveVoiceCallScreen({navigation}: ScreenProps) {
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(false);
  const {contentWidth} = useResponsive();
  return (
    <View style={styles.activeCallScreen}>
      <View style={[styles.callInner, {maxWidth: Math.min(contentWidth, 520)}]}>
        <View style={styles.activeCallHeader}><View style={styles.connectedPill}><View style={styles.liveDot} /><Text style={styles.connectedText}>Connected</Text></View><TouchableOpacity onPress={() => navigation.navigate('Settings')} style={styles.safetyPill}><Text style={styles.safetyText}>Safety</Text></TouchableOpacity></View>
        <View style={styles.callCenter}>
          <View style={styles.callAvatarRing}><Avatar uri={photos.ananya} size={128} /></View>
          <Text style={styles.callName}>Ananya Sharma</Text>
          <Text style={styles.callTimer}>04:18</Text>
          <Text style={styles.waveTextLarge}>▂▅▂▆▃▅▂</Text>
          <View style={styles.callStats}><View style={styles.callStat}><Text style={styles.callStatLabel}>Rate</Text><Text style={styles.callStatValueAmber}>₹12/min</Text></View><View style={styles.callStat}><Text style={styles.callStatLabel}>Wallet</Text><Text style={styles.callStatValue}>₹198</Text></View><View style={styles.callStat}><Text style={styles.callStatLabel}>Time left</Text><Text style={styles.callStatValueCyan}>~16m</Text></View></View>
        </View>
        <View style={styles.callControls}>
          <CircleButton label={muted ? 'Unmute' : 'Mute'} symbol="M" active={muted} onPress={() => setMuted(value => !value)} />
          <CircleButton label="Speaker" symbol="S" active={speaker} onPress={() => setSpeaker(value => !value)} />
          <CircleButton label="End" symbol="×" danger onPress={() => navigation.navigate('RecentCalls')} />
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
            <TouchableOpacity key={call.callSessionId} onPress={() => navigation.navigate('PersonProfile')} style={styles.recentRow}>
              <Avatar uri={call.peerAvatarUrl} size={52} />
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
        {error && <Text style={[styles.inputLabel, {color: Colors.danger}]}>{error}</Text>}
        <View style={styles.createRoomCard}>
          <Text style={styles.createRoomIcon}>◉</Text>
          <Text style={styles.createRoomTitle}>Start your own hangout room</Text>
          <PrimaryButton label="Create Room" onPress={() => navigation.navigate('LiveRoom')} style={styles.createRoomButton} />
        </View>
        <Text style={styles.sectionTitleBlock}>Live Now ({rooms.length})</Text>
        {rooms.length === 0 ? (
          <Text style={styles.settingsDetailText}>No live rooms at the moment</Text>
        ) : (
          <View style={[styles.roomGrid, {flexDirection: isTablet ? 'row' : 'column'}]}>
            {rooms.map(room => (
              <TouchableOpacity key={room.id} onPress={() => navigation.navigate('LiveRoom')} style={[styles.roomCard, isTablet ? {width: `${100 / columns - 2}%`} : undefined]}>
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
                    <Avatar uri={room.hostAvatarUrl || photos.ananya} size={34} />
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
  return (
    <View style={styles.screen}>
      <Header title="Late Night Chai & Stories" onBack={() => navigation.goBack()} right={<Text style={styles.liveCount}>18</Text>} />
      <Screen>
        <View style={styles.roomBanner}><View style={styles.roomBannerTop}><Text style={styles.roomTopicText}>Life & Stories</Text><Text style={styles.freeRoom}>Free Room</Text></View><Text style={styles.roomBannerTitle}>Late Night Chai & Stories</Text></View>
        <Text style={styles.sectionTitleBlock}>On Stage (4)</Text>
        <View style={styles.stageGrid}>
          {[photos.ananya, photos.rohan, photos.kavya, photos.vikram].map((photo, index) => (
            <View key={photo} style={styles.stagePerson}><Avatar uri={photo} size={74} /><Text style={styles.stageName}>{['Ananya', 'Rohan', 'Kavya', 'Vikram'][index]}</Text>{index === 0 && <View style={styles.hostBadge}><Text style={styles.hostBadgeText}>Host</Text></View>}</View>
          ))}
        </View>
        <Text style={styles.sectionTitleBlock}>Listeners (14)</Text>
        <View style={styles.listenerRow}>{[photos.aarohi, photos.priya, photos.rohan].map(photo => <Avatar key={photo} uri={photo} size={44} />)}<View style={styles.moreListeners}><Text style={styles.moreListenersText}>+11</Text></View></View>
      </Screen>
      <View style={styles.roomControls}><TouchableOpacity style={styles.roomControl}><Text style={styles.roomControlText}>Raise hand</Text></TouchableOpacity><CircleButton label="Leave" symbol="×" danger onPress={() => navigation.goBack()} /></View>
    </View>
  );
}

export function BecomeAHostScreen({navigation}: ScreenProps) {
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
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
      await applyAsHost({
        preferredLanguages: selectedLanguages,
        categories: selectedCategories,
        pricePerMinuteCoins: parseInt(selectedRate),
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
        {error && <Text style={[styles.inputLabel, {color: Colors.danger}]}>{error}</Text>}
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
          {['0', '8', '10', '15'].map(rate => (
            <TouchableOpacity key={rate} onPress={() => setSelectedRate(rate)} style={[styles.rateOption, selectedRate === rate && styles.rateOptionActive]}>
              <Text style={[styles.rateOptionText, selectedRate === rate && styles.rateOptionTextActive]}>{rate === '0' ? 'Free' : `₹${rate}/m`}</Text>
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
        {error && <Text style={[styles.inputLabel, {color: Colors.danger}]}>{error}</Text>}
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
  return (
    <View style={styles.screen}>
      <Header title="Host Earnings" onBack={() => navigation.goBack()} />
      <Screen>
        <View style={styles.earningsHero}><Text style={styles.earningsHeroLabel}>Available Earnings</Text><Text style={styles.earningsHeroAmount}>₹1,840.00</Text><Text style={styles.earningsHeroMeta}>This month • Demo</Text></View>
        <View style={styles.periodTabs}><Pill label="Today" active /><Pill label="Week" /><Pill label="Month" /></View>
        <View style={styles.earningsStats}><View style={styles.earningsStat}><Text style={styles.earningsStatLabel}>Calls</Text><Text style={styles.earningsStatValue}>6</Text></View><View style={styles.earningsStat}><Text style={styles.earningsStatLabel}>Minutes</Text><Text style={styles.earningsStatValue}>42</Text></View><View style={styles.earningsStat}><Text style={styles.earningsStatLabel}>Avg. / call</Text><Text style={styles.earningsStatValue}>₹70</Text></View></View>
        <Text style={styles.sectionTitleBlock}>Earnings History</Text>
        {[['Today, 9:42 PM', 'Ananya • 14m', '+₹120.00'], ['Today, 7:15 PM', 'Rohan • 8m', '+₹80.00'], ['Yesterday', 'Kavya • 15m', '+₹150.00'], ['Yesterday', 'Vikram • 10m', '+₹100.00']].map(([time, detail, amount]) => <View key={time + detail} style={styles.earningsHistoryRow}><View><Text style={styles.earningsHistoryTime}>{time}</Text><Text style={styles.earningsHistoryDetail}>{detail}</Text></View><Text style={styles.earningsHistoryAmount}>{amount}</Text></View>)}
      </Screen>
    </View>
  );
}

export function HostWithdrawalScreen({navigation}: ScreenProps) {
  const [loading, setLoading] = useState(true);
  const [amount, setAmount] = useState('1000');
  const [method, setMethod] = useState<'Bank' | 'UPI'>('Bank');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [balanceData, setBalanceData] = useState<{totalEarnings: number; availableBalance: number; pendingBalance: number} | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await getPayouts();
        setBalanceData(data);
        setAmount(data.availableBalance.toString());
        setLoading(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load balance');
        setLoading(false);
      }
    })();
  }, []);

  const handleRequestPayout = async () => {
    if (!amount || parseInt(amount) <= 0) {
      setError('Please enter valid amount');
      return;
    }
    setSubmitting(true);
    try {
      await requestPayout({
        amount: parseInt(amount),
        method,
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

  const availableForWithdrawal = balanceData?.availableBalance || 0;

  return (
    <View style={styles.screen}>
      <Header title="Withdraw Earnings" onBack={() => navigation.goBack()} />
      <Screen>
        {error && <Text style={[styles.inputLabel, {color: Colors.danger}]}>{error}</Text>}
        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>Available for withdrawal</Text>
          <Text style={styles.balanceAmount}>₹{availableForWithdrawal.toFixed(2)}</Text>
        </View>
        <Text style={styles.inputLabel}>Amount to Withdraw (INR)</Text>
        <TextInput 
          value={amount} 
          onChangeText={text => setAmount(text.replace(/\D/g, '').slice(0, 10))} 
          keyboardType="number-pad" 
          style={styles.withdrawInput}
          editable={!submitting}
        />
        <View style={styles.withdrawChips}>
          {['500', '1000', availableForWithdrawal.toString()].map(value => (
            <Pill 
              key={value} 
              label={value === availableForWithdrawal.toString() ? `All ₹${value}` : `₹${value}`} 
              active={amount === value} 
              onPress={() => setAmount(value)} 
            />
          ))}
        </View>
        <Text style={styles.sectionTitleBlock}>Payout Method</Text>
        {(['Bank', 'UPI'] as const).map(item => (
          <TouchableOpacity 
            key={item} 
            onPress={() => setMethod(item)} 
            style={[styles.methodCard, method === item && styles.methodCardActive]}
            disabled={submitting}
          >
            <View style={styles.radioOuter}>
              {method === item && <View style={styles.radioInner} />}
            </View>
            <Text style={styles.methodTitle}>
              {item === 'Bank' ? 'HDFC Bank •••• 4821' : 'UPI • user@okhdfc'}
            </Text>
          </TouchableOpacity>
        ))}
        <View style={styles.withdrawSummary}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Withdrawal</Text>
            <Text style={styles.summaryValue}>{`₹${amount}.00`}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Processing fee</Text>
            <Text style={styles.summarySuccess}>₹0.00</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>You receive</Text>
            <Text style={styles.summaryAccent}>{`₹${amount}.00`}</Text>
          </View>
        </View>
        <PrimaryButton 
          label={submitting ? 'Requesting...' : `Confirm Withdrawal ₹${amount}`} 
          onPress={handleRequestPayout} 
          disabled={submitting}
        />
      </Screen>
    </View>
  );
}

export function SettingsSafetyScreen({navigation}: ScreenProps) {
  const [loading, setLoading] = useState(true);
  const [blockedUsers, setBlockedUsers] = useState<{userId: string; nickname: string; reason?: string}[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await getBlockedUsers();
        setBlockedUsers(data);
        setLoading(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load block list');
        setLoading(false);
      }
    })();
  }, []);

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
        {error && <Text style={[styles.inputLabel, {color: Colors.danger}]}>{error}</Text>}
        <Text style={styles.settingsSectionLabel}>Safety & Moderation</Text>
        <TouchableOpacity style={styles.settingsDetailRow}>
          <View>
            <Text style={styles.settingsRowText}>Block List</Text>
            <Text style={styles.settingsDetailText}>{blockedUsers.length} blocked user{blockedUsers.length !== 1 ? 's' : ''}</Text>
          </View>
          <Text style={styles.settingsChevron}>›</Text>
        </TouchableOpacity>
        {blockedUsers.length > 0 && (
          <View style={{marginTop: 12}}>
            {blockedUsers.slice(0, 3).map(user => (
              <View key={user.userId} style={styles.earningsRow}>
                <Text style={styles.earningsName}>{user.nickname}</Text>
                <Text style={styles.settingsDetailText}>{user.reason || 'Blocked'}</Text>
              </View>
            ))}
            {blockedUsers.length > 3 && (
              <Text style={styles.settingsDetailText}>+ {blockedUsers.length - 3} more</Text>
            )}
          </View>
        )}
        <TouchableOpacity style={styles.settingsDetailRow}>
          <View>
            <Text style={styles.settingsRowText}>Report History</Text>
            <Text style={styles.settingsDetailText}>View submitted reports</Text>
          </View>
          <Text style={styles.settingsChevron}>›</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.settingsDetailRow}>
          <View>
            <Text style={styles.settingsRowText}>Safety Center</Text>
            <Text style={styles.settingsDetailText}>Read community guidelines</Text>
          </View>
          <Text style={styles.settingsChevron}>›</Text>
        </TouchableOpacity>
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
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
  personCallButton: {minHeight: 36, borderRadius: 18, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14},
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
});
