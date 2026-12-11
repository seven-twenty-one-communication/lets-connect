import React, {useCallback, useEffect, useState} from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  acceptCall,
  applyAsListener,
  getCategories,
  getIncomingCalls,
  getMyListenerProfile,
  rejectCall,
  setListenerOnline,
  type CallToken,
  type Category,
  type DiscoverHost,
  type IncomingCall,
  type ListenerProfile,
} from '../api/client';
import CallScreen from './CallScreen';
import ExpertRegistrationWizard from './ExpertRegistrationWizard';
import {Colors} from '../theme/colors';

interface ListenerPanelProps {
  userId: string;
  onBalanceRefresh: () => void;
}

function callHost(call: IncomingCall): DiscoverHost {
  return {
    userId: '',
    nickname: call.callerNickname,
    avatarUrl: call.callerAvatarUrl,
    languages: [],
    bio: '',
    pricePerMinuteCoins: call.ratePerMinuteCoins,
    isOnline: true,
    isOnCall: false,
    ratingAvg: 0,
    categories: [],
  };
}

export default function ListenerPanel({
  userId,
  onBalanceRefresh,
}: ListenerPanelProps) {
  const [profile, setProfile] = useState<ListenerProfile | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<number[]>([]);
  const [bio, setBio] = useState('');
  const [rate, setRate] = useState('10');
  const [incomingCalls, setIncomingCalls] = useState<IncomingCall[]>([]);
  const [activeCall, setActiveCall] = useState<{
    call: CallToken;
    host: DiscoverHost;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [mockStatusOverride, setMockStatusOverride] = useState<
    'LIVE' | 'NOT_SUBMITTED' | 'PENDING' | 'VERIFIED'
  >('LIVE');

  const refreshProfile = useCallback(async () => {
    const [listener, categoryList] = await Promise.all([
      getMyListenerProfile(),
      getCategories(),
    ]);
    setProfile(listener);
    setCategories(categoryList);
    if (listener) {
      setBio(listener.bio ?? '');
      setRate(String(listener.pricePerMinuteCoins));
      setSelectedCategoryIds(listener.categories.map(category => category.id));
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getMyListenerProfile(), getCategories()])
      .then(([listener, categoryList]) => {
        if (cancelled) {
          return;
        }
        setProfile(listener);
        setCategories(categoryList);
        if (listener) {
          setBio(listener.bio ?? '');
          setRate(String(listener.pricePerMinuteCoins));
          setSelectedCategoryIds(listener.categories.map(category => category.id));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError('Unable to load listener setup. Please try again.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (
      profile?.kycStatus !== 'VERIFIED' ||
      !profile.isOnline ||
      profile.isOnCall ||
      activeCall
    ) {
      setIncomingCalls([]);
      return;
    }

    let cancelled = false;
    let timeout: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const calls = await getIncomingCalls();
        if (!cancelled) {
          setIncomingCalls(calls);
        }
      } catch {
        if (!cancelled) {
          setError('Unable to check incoming calls. Retrying…');
        }
      }
      if (!cancelled) {
        timeout = setTimeout(poll, 2500);
      }
    };
    poll();
    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [activeCall, profile]);

  const handleAvailabilityChange = async () => {
    setError(null);
    setNotice(null);
    try {
      const nextProfile = await setListenerOnline(userId);
      setProfile(nextProfile);
      setNotice(
        nextProfile.isOnline
          ? 'You are online and can receive calls.'
          : 'You are offline and will not receive new calls.',
      );
    } catch {
      setError('Unable to change availability. Please try again.');
    }
  };

  const handleAcceptCall = async (incoming: IncomingCall) => {
    setIsSubmitting(true);
    setError(null);
    try {
      const token = await acceptCall(incoming.callSessionId);
      setIncomingCalls([]);
      setActiveCall({call: token, host: callHost(incoming)});
      setProfile(current => (current ? {...current, isOnCall: true} : current));
    } catch {
      setError('This call is no longer available. Refreshing your call list.');
      try {
        setIncomingCalls(await getIncomingCalls());
      } catch {
        setError('Unable to accept or refresh this call.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRejectCall = async (incoming: IncomingCall) => {
    setError(null);
    try {
      await rejectCall(incoming.callSessionId);
      setIncomingCalls(current =>
        current.filter(call => call.callSessionId !== incoming.callSessionId),
      );
    } catch {
      setError('Unable to decline this call. Refresh and try again.');
    }
  };

  if (activeCall) {
    return (
      <CallScreen
        call={activeCall.call}
        host={activeCall.host}
        isCaller={false}
        onClose={() => {
          setActiveCall(null);
          setProfile(current => (current ? {...current, isOnCall: false} : current));
          onBalanceRefresh();
          refreshProfile().catch(() =>
            setError('Call ended, but listener status could not be refreshed.'),
          );
        }}
      />
    );
  }

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={Colors.primaryLight} />
      </View>
    );
  }

  const liveStatus = profile?.kycStatus ?? 'NOT_SUBMITTED';
  const status =
    __DEV__ && mockStatusOverride !== 'LIVE' ? mockStatusOverride : liveStatus;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled">
      <Text style={styles.eyebrow}>HOST / LISTENER MODE</Text>
      <Text style={styles.title}>
        {status === 'VERIFIED' ? 'Your availability' : 'Become a host'}
      </Text>
      <Text style={styles.subtitle}>
        Share your conversation style, then go online when you are ready to talk.
      </Text>

      {__DEV__ && (
        <View style={styles.mockBar}>
          {(
            [
              {id: 'LIVE', label: 'Live'},
              {id: 'NOT_SUBMITTED', label: 'Apply'},
              {id: 'PENDING', label: 'Pending'},
              {id: 'VERIFIED', label: 'Verified'},
            ] as const
          ).map(item => {
            const active = mockStatusOverride === item.id;
            return (
              <TouchableOpacity
                key={item.id}
                onPress={() => setMockStatusOverride(item.id)}
                style={[styles.mockChip, active && styles.mockChipActive]}>
                <Text
                  style={[
                    styles.mockChipText,
                    active && styles.mockChipTextActive,
                  ]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {status === 'PENDING' ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Application under review</Text>
          <Text style={styles.body}>
            Your profile must be approved by a moderator before it appears in discovery or receives calls.
          </Text>
          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={() =>
              refreshProfile().catch(() =>
                setError('Unable to refresh your application status.'),
              )
            }>
            <Text style={styles.secondaryButtonText}>Check status</Text>
          </TouchableOpacity>
        </View>
      ) : status === 'VERIFIED' && profile ? (
        <>
          <View style={styles.card}>
            <View style={styles.availabilityRow}>
              <View style={styles.availabilityText}>
                <Text style={styles.cardTitle}>
                  {profile.isOnline ? 'Online' : 'Offline'}
                </Text>
                <Text style={styles.body}>
                  {profile.isOnCall
                    ? 'You are currently on a call.'
                    : profile.isOnline
                      ? 'You can receive one-to-one calls.'
                      : 'Go online when you are ready.'}
                </Text>
              </View>
              <Switch
                value={profile.isOnline}
                onValueChange={handleAvailabilityChange}
                disabled={profile.isOnCall || isSubmitting}
                trackColor={{false: Colors.border, true: Colors.primary}}
                thumbColor={Colors.textPrimary}
              />
            </View>
          </View>
          {profile.isOnline && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Incoming calls</Text>
              {incomingCalls.length ? (
                incomingCalls.map(incoming => (
                  <View key={incoming.callSessionId} style={styles.incomingCall}>
                    <View style={styles.incomingDetails}>
                      <Text style={styles.callerName}>{incoming.callerNickname}</Text>
                      <Text style={styles.body}>{incoming.categoryName}</Text>
                      <Text style={styles.rate}>
                        {incoming.ratePerMinuteCoins} coins/min
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={styles.declineButton}
                      disabled={isSubmitting}
                      onPress={() => handleRejectCall(incoming)}>
                      <Text style={styles.declineText}>Decline</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.acceptButton}
                      disabled={isSubmitting}
                      onPress={() => handleAcceptCall(incoming)}>
                      <Text style={styles.acceptText}>Answer</Text>
                    </TouchableOpacity>
                  </View>
                ))
              ) : (
                <Text style={styles.body}>Waiting for a call…</Text>
              )}
            </View>
          )}
        </>
      ) : (
        <ExpertRegistrationWizard
          categories={categories}
          initialBio={bio}
          initialRate={rate}
          initialCategoryIds={selectedCategoryIds}
          isRejected={status === 'REJECTED'}
          isSubmitting={isSubmitting}
          onSubmit={async payload => {
            setIsSubmitting(true);
            setError(null);
            setNotice(null);
            try {
              await applyAsListener(userId, payload);
              await refreshProfile();
              setNotice(
                'Application submitted. A moderator must approve it before you can go online.',
              );
            } catch {
              if (__DEV__ && mockStatusOverride !== 'LIVE') {
                setMockStatusOverride('PENDING');
              } else {
                setError(
                  'Unable to submit your application. Check the details and try again.',
                );
              }
            } finally {
              setIsSubmitting(false);
            }
          }}
        />
      )}
      {notice && <Text style={styles.notice}>{notice}</Text>}
      {error && <Text style={styles.error}>{error}</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 30,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyebrow: {
    color: Colors.primaryLight,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 24,
    fontWeight: '900',
    marginTop: 6,
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 8,
    marginBottom: 14,
  },
  mockBar: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 16,
    backgroundColor: Colors.surface,
    padding: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  mockChip: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 999,
    alignItems: 'center',
  },
  mockChipActive: {
    backgroundColor: Colors.primary,
  },
  mockChipText: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  mockChipTextActive: {
    color: Colors.textPrimary,
  },
  card: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 18,
    padding: 17,
    marginBottom: 14,
  },
  cardTitle: {
    color: Colors.textPrimary,
    fontWeight: '800',
    fontSize: 16,
  },
  body: {
    color: Colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 5,
  },
  availabilityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  availabilityText: {
    flex: 1,
    paddingRight: 12,
  },
  incomingCall: {
    borderTopColor: Colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 13,
    marginTop: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  incomingDetails: {
    flex: 1,
  },
  callerName: {
    color: Colors.textPrimary,
    fontWeight: '800',
  },
  rate: {
    color: Colors.coins,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 4,
  },
  acceptButton: {
    backgroundColor: Colors.primary,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  acceptText: {
    color: Colors.textPrimary,
    fontWeight: '800',
  },
  declineButton: {
    backgroundColor: Colors.surfaceLight,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  declineText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  fieldLabel: {
    color: Colors.textPrimary,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 7,
  },
  categoryList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryChip: {
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 11,
    paddingVertical: 8,
    backgroundColor: Colors.background,
  },
  categoryChipSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary,
  },
  categoryText: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  categoryTextSelected: {
    color: Colors.textPrimary,
  },
  input: {
    minHeight: 46,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 11,
    paddingHorizontal: 12,
    color: Colors.textPrimary,
  },
  bioInput: {
    height: 94,
    paddingTop: 12,
  },
  disclaimer: {
    color: Colors.textMuted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 8,
  },
  primaryButton: {
    minHeight: 46,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 18,
  },
  primaryButtonText: {
    color: Colors.textPrimary,
    fontWeight: '800',
  },
  secondaryButton: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.surfaceLight,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginTop: 16,
  },
  secondaryButtonText: {
    color: Colors.primaryLight,
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.55,
  },
  notice: {
    color: Colors.onSuccessContainer,
    marginTop: 6,
    textAlign: 'center',
  },
  error: {
    color: Colors.onErrorContainer,
    marginTop: 8,
    textAlign: 'center',
  },
});
