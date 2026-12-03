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
import {type IncomingCall} from '../api/client';
import {Colors} from '../theme/colors';

interface IncomingCallModalProps {
  call: IncomingCall | null;
  isBusy: boolean;
  onAccept: (call: IncomingCall) => void;
  onReject: (call: IncomingCall) => void;
}

export default function IncomingCallModal({
  call,
  isBusy,
  onAccept,
  onReject,
}: IncomingCallModalProps) {
  if (!call) return null;

  return (
    <Modal visible transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.badge}>INCOMING AUDIO CALL</Text>

          <ProfileAvatar
            nickname={call.callerNickname}
            avatarUrl={call.callerAvatarUrl}
            size={96}
          />

          <Text style={styles.callerName}>{call.callerNickname}</Text>
          <Text style={styles.topicText}>
            Topic: {call.categoryName || 'Casual Chit-Chat'}
          </Text>
          <Text style={styles.rateText}>
            Rate: 🪙 {call.ratePerMinuteCoins} coins/min
          </Text>

          <View style={styles.actionsRow}>
            <TouchableOpacity
              disabled={isBusy}
              onPress={() => onReject(call)}
              style={styles.rejectBtn}>
              <Text style={styles.actionText}>Decline</Text>
            </TouchableOpacity>

            <TouchableOpacity
              disabled={isBusy}
              onPress={() => onAccept(call)}
              style={styles.acceptBtn}>
              {isBusy ? (
                <ActivityIndicator color={Colors.textPrimary} />
              ) : (
                <Text style={styles.actionText}>Accept</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(7, 11, 20, 0.94)',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 28,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.primary,
    gap: 12,
  },
  badge: {
    color: Colors.online,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: 8,
  },
  callerName: {
    fontSize: 26,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginTop: 6,
  },
  topicText: {
    fontSize: 14,
    color: Colors.primaryLight,
    fontWeight: '600',
  },
  rateText: {
    fontSize: 14,
    color: Colors.coins,
    fontWeight: '700',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 20,
    width: '100%',
  },
  rejectBtn: {
    flex: 1,
    backgroundColor: Colors.busy,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    minHeight: 52,
    justifyContent: 'center',
  },
  acceptBtn: {
    flex: 1,
    backgroundColor: Colors.online,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    minHeight: 52,
    justifyContent: 'center',
  },
  actionText: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '800',
  },
});
