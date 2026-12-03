import React, {useCallback, useEffect, useState} from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import ProfileAvatar from '../components/ProfileAvatar';
import {getCallHistory, type CallHistoryItem} from '../api/client';
import {Colors} from '../theme/colors';

interface HistoryScreenProps {
  onRateCall: (item: CallHistoryItem) => void;
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}m ${s}s`;
}

export default function HistoryScreen({onRateCall}: HistoryScreenProps) {
  const [items, setItems] = useState<CallHistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await getCallHistory();
      setItems(data);
    } catch {
      // Keep existing list on transient error
    }
  }, []);

  useEffect(() => {
    load().finally(() => setIsLoading(false));
  }, [load]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await load();
    setIsRefreshing(false);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Call History</Text>
        <Text style={styles.subtitle}>Your recent voice conversations</Text>
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              tintColor={Colors.primary}
            />
          }>
          {items.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No calls yet</Text>
              <Text style={styles.emptySubtitle}>
                Head to Discover and start your first voice conversation.
              </Text>
            </View>
          ) : (
            items.map(item => (
              <View key={item.callSessionId} style={styles.card}>
                <View style={styles.row}>
                  <ProfileAvatar
                    nickname={item.peerNickname}
                    avatarUrl={item.peerAvatarUrl}
                    size={48}
                  />
                  <View style={{flex: 1}}>
                    <View style={styles.topRow}>
                      <Text style={styles.name}>{item.peerNickname}</Text>
                      <Text
                        style={[
                          styles.statusBadge,
                          item.status === 'COMPLETED' && {color: Colors.online},
                        ]}>
                        {item.status}
                      </Text>
                    </View>
                    <Text style={styles.meta}>
                      {item.role === 'CALLER' ? 'Outgoing' : 'Incoming'} •{' '}
                      {formatDuration(item.durationSeconds)}
                    </Text>
                  </View>
                </View>

                <View style={styles.footer}>
                  <Text style={styles.coinsText}>
                    {item.role === 'CALLER'
                      ? `Spent: 🪙 ${item.totalCoinsCharged}`
                      : `Earned: 🪙 ${item.listenerCoinsEarned}`}
                  </Text>
                  {item.role === 'CALLER' &&
                    item.status === 'COMPLETED' &&
                    !item.reviewed && (
                      <TouchableOpacity
                        onPress={() => onRateCall(item)}
                        style={styles.rateBtn}>
                        <Text style={styles.rateBtnText}>Rate Call</Text>
                      </TouchableOpacity>
                    )}
                </View>
              </View>
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  subtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    gap: 12,
  },
  emptyCard: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    marginTop: 20,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  emptySubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 6,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 15,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  statusBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  meta: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 3,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceLight,
    paddingTop: 10,
  },
  coinsText: {
    color: Colors.coins,
    fontSize: 13,
    fontWeight: '700',
  },
  rateBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  rateBtnText: {
    color: Colors.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
});
