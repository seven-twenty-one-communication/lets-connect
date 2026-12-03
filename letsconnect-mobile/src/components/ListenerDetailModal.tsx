import React from 'react';
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import ProfileAvatar from './ProfileAvatar';
import {type DiscoverHost} from '../api/client';
import {Colors} from '../theme/colors';

interface ListenerDetailModalProps {
  host: DiscoverHost | null;
  coinBalance: number;
  isStartingCall: boolean;
  onClose: () => void;
  onConfirmCall: (host: DiscoverHost) => void;
  onRecharge: () => void;
}

export default function ListenerDetailModal({
  host,
  coinBalance,
  isStartingCall,
  onClose,
  onConfirmCall,
  onRecharge,
}: ListenerDetailModalProps) {
  if (!host) return null;

  const estimatedMinutes = Math.floor(coinBalance / Math.max(1, host.pricePerMinuteCoins));
  const hasEnoughBalance = coinBalance >= host.pricePerMinuteCoins;

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.handle} />

          <View style={styles.profileHeader}>
            <ProfileAvatar
              nickname={host.nickname}
              avatarUrl={host.avatarUrl}
              size={72}
              showOnlineDot
              isOnline={host.isOnline}
              isOnCall={host.isOnCall}
            />
            <View style={styles.headerText}>
              <Text style={styles.name}>{host.nickname}</Text>
              <Text style={styles.meta}>
                ★ {(host.ratingAvg || 5.0).toFixed(1)} • {host.languages?.join(', ') || 'Hindi, English'}
              </Text>
            </View>
          </View>

          <Text style={styles.bio}>
            {host.bio || 'Verified Connecto listener ready for a friendly conversation.'}
          </Text>

          <View style={styles.pricingBox}>
            <View style={styles.pricingRow}>
              <Text style={styles.pricingLabel}>Calling Rate</Text>
              <Text style={styles.pricingValue}>🪙 {host.pricePerMinuteCoins} / min</Text>
            </View>
            <View style={styles.pricingRow}>
              <Text style={styles.pricingLabel}>Your Wallet</Text>
              <Text style={styles.pricingValue}>
                🪙 {coinBalance} (~{estimatedMinutes} mins)
              </Text>
            </View>
            <Text style={styles.billingNote}>
              Billing starts only after audio connects. 0 coins charged if missed or rejected.
            </Text>
          </View>

          {!hasEnoughBalance ? (
            <TouchableOpacity onPress={onRecharge} style={styles.rechargeBtn}>
              <Text style={styles.primaryBtnText}>
                Insufficient Coins — Recharge Wallet
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              disabled={isStartingCall || host.isOnCall}
              onPress={() => onConfirmCall(host)}
              style={[
                styles.callBtn,
                (isStartingCall || host.isOnCall) && {opacity: 0.55},
              ]}>
              {isStartingCall ? (
                <ActivityIndicator color={Colors.textPrimary} />
              ) : (
                <Text style={styles.primaryBtnText}>
                  {host.isOnCall ? 'Listener is Busy' : 'Confirm & Start Audio Call'}
                </Text>
              )}
            </TouchableOpacity>
          )}

          <TouchableOpacity onPress={onClose} style={styles.cancelBtn}>
            <Text style={styles.cancelBtnText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    padding: 22,
    borderTopWidth: 1,
    borderColor: Colors.border,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    alignSelf: 'center',
    marginBottom: 18,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 14,
  },
  headerText: {
    flex: 1,
  },
  name: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  meta: {
    fontSize: 13,
    color: Colors.primaryLight,
    marginTop: 4,
  },
  bio: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
    marginBottom: 18,
  },
  pricingBox: {
    backgroundColor: Colors.background,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 8,
    marginBottom: 18,
  },
  pricingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  pricingLabel: {
    color: Colors.textSecondary,
    fontSize: 13,
  },
  pricingValue: {
    color: Colors.coins,
    fontWeight: '700',
    fontSize: 14,
  },
  billingNote: {
    color: Colors.textMuted,
    fontSize: 12,
    marginTop: 4,
  },
  callBtn: {
    backgroundColor: Colors.online,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    minHeight: 50,
    justifyContent: 'center',
  },
  rechargeBtn: {
    backgroundColor: Colors.coins,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  cancelBtn: {
    paddingVertical: 14,
    alignItems: 'center',
  },
  cancelBtnText: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
});
