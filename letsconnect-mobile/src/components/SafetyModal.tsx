import React, {useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {blockUser, reportUser} from '../api/client';
import {Colors} from '../theme/colors';

const REPORT_REASONS = [
  'Harassment or Abuse',
  'Inappropriate / Explicit Content',
  'Soliciting Off-Platform Contact',
  'Spam or Scam',
];

interface SafetyModalProps {
  visible: boolean;
  currentUserId: string;
  targetUserId: string;
  targetNickname: string;
  onBlocked: (blockedUserId: string) => void;
  onClose: () => void;
}

export default function SafetyModal({
  visible,
  currentUserId,
  targetUserId,
  targetNickname,
  onBlocked,
  onClose,
}: SafetyModalProps) {
  const [isWorking, setIsWorking] = useState(false);

  if (!visible) return null;

  const handleReport = async (reason: string) => {
    setIsWorking(true);
    try {
      await reportUser(currentUserId, targetUserId, reason);
      Alert.alert('Report Submitted', 'Thank you for keeping Connecto safe.');
      onClose();
    } catch (err) {
      Alert.alert(
        'Error',
        err instanceof Error ? err.message : 'Unable to submit report',
      );
    } finally {
      setIsWorking(false);
    }
  };

  const handleBlock = async () => {
    setIsWorking(true);
    try {
      await blockUser(currentUserId, targetUserId);
      onBlocked(targetUserId);
      Alert.alert('Blocked', `${targetNickname} has been blocked.`);
      onClose();
    } catch (err) {
      Alert.alert(
        'Error',
        err instanceof Error ? err.message : 'Unable to block user',
      );
    } finally {
      setIsWorking(false);
    }
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <Text style={styles.title}>Safety Actions for {targetNickname}</Text>
          <Text style={styles.subtitle}>
            Select a reason to report, or block this user immediately.
          </Text>

          {isWorking ? (
            <ActivityIndicator color={Colors.primary} style={{marginVertical: 24}} />
          ) : (
            <View style={styles.optionsList}>
              {REPORT_REASONS.map(reason => (
                <TouchableOpacity
                  key={reason}
                  onPress={() => handleReport(reason)}
                  style={styles.reasonBtn}>
                  <Text style={styles.reasonText}>Report: {reason}</Text>
                </TouchableOpacity>
              ))}

              <TouchableOpacity onPress={handleBlock} style={styles.blockBtn}>
                <Text style={styles.blockText}>Block {targetNickname}</Text>
              </TouchableOpacity>
            </View>
          )}

          <TouchableOpacity onPress={onClose} style={styles.cancelBtn}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 22,
    borderTopWidth: 1,
    borderColor: Colors.border,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 4,
    marginBottom: 16,
  },
  optionsList: {
    gap: 10,
  },
  reasonBtn: {
    backgroundColor: Colors.surfaceLight,
    padding: 14,
    borderRadius: 12,
  },
  reasonText: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  blockBtn: {
    backgroundColor: 'rgba(239, 68, 68, 0.16)',
    borderWidth: 1,
    borderColor: Colors.busy,
    padding: 14,
    borderRadius: 12,
    marginTop: 4,
  },
  blockText: {
    color: Colors.busy,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  cancelBtn: {
    paddingVertical: 14,
    alignItems: 'center',
  },
  cancelText: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
});
