import React, {useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import ProfileAvatar from '../components/ProfileAvatar';
import {
  getBlockedUsers,
  unblockUser,
  updateMyProfile,
  type BlockedUser,
  type MeProfile,
} from '../api/client';
import {Colors} from '../theme/colors';

interface ProfileScreenProps {
  profile: MeProfile;
  coinBalance: number;
  onProfileUpdated: (updated: MeProfile) => void;
  onOpenWallet: () => void;
  onLogout: () => void;
}

export default function ProfileScreen({
  profile,
  coinBalance,
  onProfileUpdated,
  onOpenWallet,
  onLogout,
}: ProfileScreenProps) {
  const [nickname, setNickname] = useState(profile.nickname);
  const [languagesText, setLanguagesText] = useState(
    profile.preferredLanguages?.join(', ') || 'Hindi, English',
  );
  const [blockedUsers, setBlockedUsers] = useState<BlockedUser[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    getBlockedUsers(profile.userId)
      .then(setBlockedUsers)
      .catch(() => setBlockedUsers([]));
  }, [profile.userId]);

  const handleSave = async () => {
    const trimmed = nickname.trim();
    if (trimmed.length < 2) {
      Alert.alert('Invalid Name', 'Nickname must be at least 2 characters.');
      return;
    }
    setIsSaving(true);
    try {
      const langs = languagesText
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);
      const updated = await updateMyProfile({
        nickname: trimmed,
        preferredLanguages: langs.length ? langs : ['Hindi'],
      });
      onProfileUpdated(updated);
      Alert.alert('Saved', 'Your profile has been updated.');
    } catch (err) {
      Alert.alert(
        'Error',
        err instanceof Error ? err.message : 'Unable to update profile',
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleUnblock = async (blockedUserId: string) => {
    try {
      await unblockUser(profile.userId, blockedUserId);
      setBlockedUsers(prev => prev.filter(u => u.userId !== blockedUserId));
    } catch {
      Alert.alert('Error', 'Could not unblock user.');
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.heroCard}>
        <ProfileAvatar
          nickname={profile.nickname}
          avatarUrl={profile.avatarUrl}
          size={72}
        />
        <Text style={styles.heroName}>{profile.nickname}</Text>
        <Text style={styles.heroRole}>Role: {profile.role}</Text>
        <TouchableOpacity onPress={onOpenWallet} style={styles.walletBtn}>
          <Text style={styles.walletBtnText}>🪙 {coinBalance} Coins • Manage Wallet</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Edit Profile</Text>
        <Text style={styles.label}>Nickname</Text>
        <TextInput
          value={nickname}
          onChangeText={setNickname}
          style={styles.input}
          placeholderTextColor={Colors.textMuted}
        />

        <Text style={styles.label}>Spoken Languages (comma separated)</Text>
        <TextInput
          value={languagesText}
          onChangeText={setLanguagesText}
          style={styles.input}
          placeholderTextColor={Colors.textMuted}
        />

        <TouchableOpacity
          disabled={isSaving}
          onPress={handleSave}
          style={styles.saveBtn}>
          {isSaving ? (
            <ActivityIndicator color={Colors.textPrimary} />
          ) : (
            <Text style={styles.saveBtnText}>Save Profile</Text>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Blocked Users ({blockedUsers.length})</Text>
        {blockedUsers.length === 0 ? (
          <Text style={styles.mutedText}>You have not blocked anyone.</Text>
        ) : (
          blockedUsers.map(user => (
            <View key={user.userId} style={styles.blockedRow}>
              <Text style={styles.blockedName}>{user.nickname}</Text>
              <TouchableOpacity
                onPress={() => handleUnblock(user.userId)}
                style={styles.unblockBtn}>
                <Text style={styles.unblockText}>Unblock</Text>
              </TouchableOpacity>
            </View>
          ))
        )}
      </View>

      <TouchableOpacity onPress={onLogout} style={styles.logoutBtn}>
        <Text style={styles.logoutText}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    gap: 16,
    paddingBottom: 40,
    backgroundColor: Colors.background,
  },
  heroCard: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 22,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 8,
  },
  heroName: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginTop: 4,
  },
  heroRole: {
    fontSize: 12,
    color: Colors.primaryLight,
    fontWeight: '700',
  },
  walletBtn: {
    marginTop: 6,
    backgroundColor: 'rgba(245, 158, 11, 0.14)',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: Colors.coins,
  },
  walletBtnText: {
    color: Colors.coins,
    fontWeight: '700',
    fontSize: 13,
  },
  sectionCard: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  label: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  input: {
    backgroundColor: Colors.background,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: Colors.textPrimary,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  saveBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 4,
  },
  saveBtnText: {
    color: Colors.textPrimary,
    fontWeight: '700',
    fontSize: 14,
  },
  mutedText: {
    color: Colors.textMuted,
    fontSize: 13,
  },
  blockedRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  blockedName: {
    color: Colors.textPrimary,
    fontSize: 14,
  },
  unblockBtn: {
    backgroundColor: Colors.surfaceLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  unblockText: {
    color: Colors.primaryLight,
    fontSize: 12,
    fontWeight: '700',
  },
  logoutBtn: {
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    borderWidth: 1,
    borderColor: Colors.busy,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
  },
  logoutText: {
    color: Colors.busy,
    fontWeight: '700',
    fontSize: 15,
  },
});
