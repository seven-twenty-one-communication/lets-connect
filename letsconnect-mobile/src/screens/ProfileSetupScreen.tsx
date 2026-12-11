import React, {useState} from 'react';
import {
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {updateMyProfile, type MeProfile} from '../api/client';
import {Colors} from '../theme/colors';

const LANGUAGES = [
  'Hindi',
  'English',
  'Tamil',
  'Telugu',
  'Bengali',
  'Kannada',
  'Marathi',
  'Punjabi',
  'Gujarati',
  'Malayalam',
];

interface ProfileSetupScreenProps {
  profile: MeProfile;
  onComplete: (updated: MeProfile) => void;
}

export default function ProfileSetupScreen({
  profile,
  onComplete,
}: ProfileSetupScreenProps) {
  const [nickname, setNickname] = useState(profile.nickname || '');
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>(
    profile.preferredLanguages?.length ? profile.preferredLanguages : ['Hindi', 'English'],
  );
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleLanguage = (lang: string) => {
    setSelectedLanguages(prev =>
      prev.includes(lang) ? prev.filter(item => item !== lang) : [...prev, lang],
    );
  };

  const handleSave = async () => {
    const trimmed = nickname.trim();
    if (trimmed.length < 2) {
      setError('Please enter a display nickname (at least 2 characters).');
      return;
    }
    if (selectedLanguages.length === 0) {
      setError('Select at least one language you speak.');
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      const updated = await updateMyProfile({
        nickname: trimmed,
        preferredLanguages: selectedLanguages,
      });
      onComplete(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Set up your Connecto identity</Text>
        <Text style={styles.subtitle}>
          Pick a nickname and languages. Your phone number stays 100% hidden.
        </Text>

        {error && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.label}>Display Nickname</Text>
          <TextInput
            value={nickname}
            onChangeText={setNickname}
            placeholder="e.g. Aarav, Meera, Sky"
            placeholderTextColor={Colors.textMuted}
            maxLength={25}
            style={styles.input}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Languages You Speak</Text>
          <View style={styles.chipsWrap}>
            {LANGUAGES.map(lang => {
              const active = selectedLanguages.includes(lang);
              return (
                <TouchableOpacity
                  key={lang}
                  onPress={() => toggleLanguage(lang)}
                  style={[styles.chip, active && styles.chipActive]}>
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {lang}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <TouchableOpacity
          disabled={isSaving}
          onPress={handleSave}
          style={[styles.primaryButton, isSaving && {opacity: 0.6}]}>
          {isSaving ? (
            <ActivityIndicator color={Colors.textPrimary} />
          ) : (
            <Text style={styles.primaryButtonText}>Start Exploring</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: 24,
    paddingTop: 40,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 8,
    marginBottom: 24,
    lineHeight: 20,
  },
  errorBox: {
    backgroundColor: Colors.errorContainer,
    borderWidth: 1,
    borderColor: Colors.busy,
    borderRadius: 12,
    padding: 10,
    marginBottom: 16,
  },
  errorText: {
    color: Colors.onErrorContainer,
    fontSize: 13,
  },
  section: {
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 10,
  },
  input: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: Colors.textPrimary,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  chipTextActive: {
    color: Colors.textPrimary,
  },
  primaryButton: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  primaryButtonText: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
});
