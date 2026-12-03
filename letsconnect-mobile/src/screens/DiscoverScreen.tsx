import React from 'react';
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
import {type Category, type DiscoverHost} from '../api/client';
import {Colors} from '../theme/colors';

const LANGUAGE_FILTERS = ['All', 'Hindi', 'English', 'Tamil', 'Telugu', 'Bengali', 'Kannada'];

interface DiscoverScreenProps {
  coinBalance: number;
  categories: Category[];
  hosts: DiscoverHost[];
  selectedTopicSlug: string;
  selectedLanguage: string;
  isLoading: boolean;
  isRefreshing: boolean;
  onSelectTopic: (slug: string) => void;
  onSelectLanguage: (lang: string) => void;
  onRefresh: () => void;
  onOpenWallet: () => void;
  onSelectHost: (host: DiscoverHost) => void;
  onOpenSafety: (host: DiscoverHost) => void;
}

export default function DiscoverScreen({
  coinBalance,
  categories,
  hosts,
  selectedTopicSlug,
  selectedLanguage,
  isLoading,
  isRefreshing,
  onSelectTopic,
  onSelectLanguage,
  onRefresh,
  onOpenWallet,
  onSelectHost,
  onOpenSafety,
}: DiscoverScreenProps) {
  return (
    <View style={styles.container}>
      {/* Top Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Discover</Text>
          <Text style={styles.headerSubtitle}>Tap a verified listener to talk now</Text>
        </View>
        <TouchableOpacity onPress={onOpenWallet} style={styles.walletPill}>
          <Text style={styles.walletCoinIcon}>🪙</Text>
          <Text style={styles.walletText}>{coinBalance}</Text>
          <Text style={styles.walletPlus}>+</Text>
        </TouchableOpacity>
      </View>

      {/* Topic Chips */}
      <View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}>
          <TouchableOpacity
            onPress={() => onSelectTopic('all')}
            style={[styles.topicChip, selectedTopicSlug === 'all' && styles.topicChipActive]}>
            <Text
              style={[
                styles.topicText,
                selectedTopicSlug === 'all' && styles.topicTextActive,
              ]}>
              All Topics
            </Text>
          </TouchableOpacity>
          {categories.map(cat => {
            const active = selectedTopicSlug === cat.slug;
            return (
              <TouchableOpacity
                key={cat.id}
                onPress={() => onSelectTopic(cat.slug)}
                style={[styles.topicChip, active && styles.topicChipActive]}>
                <Text style={[styles.topicText, active && styles.topicTextActive]}>
                  {cat.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Language Filter Pills */}
      <View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.langRow}>
          {LANGUAGE_FILTERS.map(lang => {
            const active = selectedLanguage === lang;
            return (
              <TouchableOpacity
                key={lang}
                onPress={() => onSelectLanguage(lang)}
                style={[styles.langChip, active && styles.langChipActive]}>
                <Text style={[styles.langText, active && styles.langTextActive]}>
                  {lang}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Host List */}
      {isLoading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.stateText}>Finding online listeners…</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={onRefresh}
              tintColor={Colors.primary}
            />
          }>
          {hosts.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No listeners online right now</Text>
              <Text style={styles.emptySubtitle}>
                Try clearing your topic or language filter, or pull down to refresh.
              </Text>
              {(selectedTopicSlug !== 'all' || selectedLanguage !== 'All') && (
                <TouchableOpacity
                  onPress={() => {
                    onSelectTopic('all');
                    onSelectLanguage('All');
                  }}
                  style={styles.clearButton}>
                  <Text style={styles.clearButtonText}>Clear Filters</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            hosts.map(host => (
              <TouchableOpacity
                key={host.userId}
                activeOpacity={0.88}
                onPress={() => onSelectHost(host)}
                style={styles.hostCard}>
                <View style={styles.hostRow}>
                  <ProfileAvatar
                    nickname={host.nickname}
                    avatarUrl={host.avatarUrl}
                    size={56}
                    showOnlineDot
                    isOnline={host.isOnline}
                    isOnCall={host.isOnCall}
                  />
                  <View style={styles.hostInfo}>
                    <View style={styles.hostNameRow}>
                      <Text style={styles.hostName}>{host.nickname}</Text>
                      <Text style={styles.ratingBadge}>
                        ★ {(host.ratingAvg || 5.0).toFixed(1)}
                      </Text>
                    </View>
                    <Text style={styles.hostLangs} numberOfLines={1}>
                      {host.languages?.join(' • ') || 'Hindi • English'}
                    </Text>
                    <Text style={styles.hostBio} numberOfLines={2}>
                      {host.bio || 'Friendly listener ready to talk.'}
                    </Text>
                  </View>
                </View>

                <View style={styles.hostFooter}>
                  <View style={styles.rateBadge}>
                    <Text style={styles.rateText}>
                      🪙 {host.pricePerMinuteCoins}/min
                    </Text>
                  </View>

                  <View style={styles.hostActions}>
                    <TouchableOpacity
                      onPress={() => onOpenSafety(host)}
                      style={styles.moreBtn}>
                      <Text style={styles.moreBtnText}>•••</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      disabled={host.isOnCall}
                      onPress={() => onSelectHost(host)}
                      style={[
                        styles.callBtn,
                        host.isOnCall && styles.callBtnBusy,
                      ]}>
                      <Text style={styles.callBtnText}>
                        {host.isOnCall ? 'Busy' : 'Call Now'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableOpacity>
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 10,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  headerSubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  walletPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: Colors.coins,
    gap: 6,
  },
  walletCoinIcon: {
    fontSize: 14,
  },
  walletText: {
    color: Colors.coins,
    fontWeight: '800',
    fontSize: 15,
  },
  walletPlus: {
    color: Colors.textPrimary,
    fontWeight: '800',
    fontSize: 15,
  },
  chipsRow: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    gap: 8,
  },
  topicChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  topicChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  topicText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  topicTextActive: {
    color: Colors.textPrimary,
  },
  langRow: {
    paddingHorizontal: 20,
    paddingBottom: 10,
    gap: 8,
  },
  langChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: Colors.surfaceLight,
  },
  langChipActive: {
    backgroundColor: 'rgba(236, 72, 153, 0.2)',
    borderWidth: 1,
    borderColor: Colors.secondary,
  },
  langText: {
    color: Colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  langTextActive: {
    color: Colors.secondary,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    gap: 14,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  stateText: {
    color: Colors.textSecondary,
    fontSize: 14,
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
    lineHeight: 19,
  },
  clearButton: {
    marginTop: 16,
    backgroundColor: Colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
  },
  clearButtonText: {
    color: Colors.textPrimary,
    fontWeight: '700',
    fontSize: 13,
  },
  hostCard: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  hostRow: {
    flexDirection: 'row',
    gap: 14,
  },
  hostInfo: {
    flex: 1,
  },
  hostNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  hostName: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  ratingBadge: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.coins,
  },
  hostLangs: {
    fontSize: 12,
    color: Colors.primaryLight,
    marginTop: 2,
    fontWeight: '600',
  },
  hostBio: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 6,
    lineHeight: 18,
  },
  hostFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceLight,
  },
  rateBadge: {
    backgroundColor: 'rgba(245, 158, 11, 0.14)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  rateText: {
    color: Colors.coins,
    fontWeight: '700',
    fontSize: 13,
  },
  hostActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  moreBtn: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: Colors.surfaceLight,
  },
  moreBtnText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  callBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    minHeight: 40,
    justifyContent: 'center',
  },
  callBtnBusy: {
    backgroundColor: Colors.surfaceLight,
  },
  callBtnText: {
    color: Colors.textPrimary,
    fontWeight: '700',
    fontSize: 14,
  },
});
