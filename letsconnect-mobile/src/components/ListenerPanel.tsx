import React, {useCallback, useEffect, useState} from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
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

  const handleApply = async () => {
    const parsedRate = Number(rate);
    if (selectedCategoryIds.length === 0) {
      setError('Choose at least one conversation topic.');
      return;
    }
    if (!Number.isInteger(parsedRate) || parsedRate < 1 || parsedRate > 10000) {
      setError('Enter a whole-number rate between 1 and 10,000 coins per minute.');
      return;
    }
    setIsSubmitting(true);
    setError(null);
    setNotice(null);
    try {
      await applyAsListener(userId, {
        bio: bio.trim(),
        pricePerMinuteCoins: parsedRate,
        categoryIds: selectedCategoryIds,
      });
      await refreshProfile();
      setNotice('Application submitted. A moderator must approve it before you can go online.');
    } catch {
      setError('Unable to submit your application. Check the details and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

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

  const status = profile?.kycStatus ?? 'NOT_SUBMITTED';

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled">
      <Text style={styles.eyebrow}>LISTENER MODE</Text>
      <Text style={styles.title}>
        {status === 'VERIFIED' ? 'Your availability' : 'Become a listener'}
      </Text>
      <Text style={styles.subtitle}>
        Share your conversation style, then go online when you are ready to talk.
      </Text>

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
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            {status === 'REJECTED' ? 'Update your application' : 'Tell us about you'}
          </Text>
          <Text style={styles.body}>
            Choose the topics you enjoy and suggest a profile rate. Your application must be reviewed before discovery.
          </Text>
          <Text style={styles.fieldLabel}>Conversation topics</Text>
          <View style={styles.categoryList}>
            {categories.map(category => {
              const selected = selectedCategoryIds.includes(category.id);
              return (
                <TouchableOpacity
                  key={category.id}
                  style={[styles.categoryChip, selected && styles.categoryChipSelected]}
                  onPress={() =>
                    setSelectedCategoryIds(current =>
                      selected
                        ? current.filter(id => id !== category.id)
                        : [...current, category.id],
                    )
                  }>
                  <Text
                    style={[
                      styles.categoryText,
                      selected && styles.categoryTextSelected,
                    ]}>
                    {category.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <Text style={styles.fieldLabel}>Short introduction</Text>
          <TextInput
            style={[styles.input, styles.bioInput]}
            value={bio}
            onChangeText={setBio}
            placeholder="What kind of conversations do you enjoy?"
            placeholderTextColor={Colors.textMuted}
            maxLength={2000}
            multiline
            textAlignVertical="top"
          />
          <Text style={styles.fieldLabel}>Proposed rate (coins per minute)</Text>
          <TextInput
            style={styles.input}
            value={rate}
            onChangeText={setRate}
            keyboardType="number-pad"
            maxLength={5}
          />
          <Text style={styles.disclaimer}>
            The proposed rate is subject to moderator review and is not active until approved.
          </Text>
          <TouchableOpacity
            style={[styles.primaryButton, isSubmitting && styles.disabled]}
            disabled={isSubmitting}
            onPress={handleApply}>
            {isSubmitting ? (
              <ActivityIndicator color={Colors.textPrimary} />
            ) : (
              <Text style={styles.primaryButtonText}>Submit application</Text>
            )}
          </TouchableOpacity>
        </View>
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
    marginBottom: 18,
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
    color: '#7DE1B0',
    marginTop: 6,
    textAlign: 'center',
  },
  error: {
    color: '#FF9A9A',
    marginTop: 8,
    textAlign: 'center',
  },
});
