import React, {useState} from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {type Category} from '../api/client';
import {Colors} from '../theme/colors';

const QUICK_RATES = [5, 10, 15, 20];

interface ExpertRegistrationWizardProps {
  categories: Category[];
  initialBio?: string;
  initialRate?: string;
  initialCategoryIds?: number[];
  isRejected?: boolean;
  isSubmitting: boolean;
  onSubmit: (payload: {
    bio: string;
    pricePerMinuteCoins: number;
    categoryIds: number[];
  }) => Promise<void>;
}

export default function ExpertRegistrationWizard({
  categories,
  initialBio = '',
  initialRate = '10',
  initialCategoryIds = [],
  isRejected = false,
  isSubmitting,
  onSubmit,
}: ExpertRegistrationWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedCategoryIds, setSelectedCategoryIds] =
    useState<number[]>(initialCategoryIds);
  const [bio, setBio] = useState(initialBio);
  const [rate, setRate] = useState(initialRate);
  const [agreedToRules, setAgreedToRules] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const parsedRate = Number(rate);
  const isRateValid =
    Number.isInteger(parsedRate) && parsedRate >= 1 && parsedRate <= 10000;

  const toggleCategory = (id: number) => {
    setSelectedCategoryIds(current =>
      current.includes(id)
        ? current.filter(item => item !== id)
        : current.length < 4
          ? [...current, id]
          : current,
    );
  };

  const handleNextFromStep1 = () => {
    if (selectedCategoryIds.length === 0) {
      setLocalError('Select at least 1 conversation topic.');
      return;
    }
    if (bio.trim().length < 10) {
      setLocalError('Write a short intro (at least 10 characters).');
      return;
    }
    setLocalError(null);
    setStep(2);
  };

  const handleNextFromStep2 = () => {
    if (!isRateValid) {
      setLocalError('Enter a whole-number rate between 1 and 10,000 coins/min.');
      return;
    }
    setLocalError(null);
    setStep(3);
  };

  const handleFinalSubmit = async () => {
    if (!agreedToRules) {
      setLocalError('Please accept the 18+ & Safety Code of Conduct.');
      return;
    }
    setLocalError(null);
    await onSubmit({
      bio: bio.trim(),
      pricePerMinuteCoins: parsedRate,
      categoryIds: selectedCategoryIds,
    });
  };

  return (
    <View style={styles.card}>
      {/* Step Progress Header */}
      <View style={styles.progressHeader}>
        <Text style={styles.stepLabel}>Step {step} of 3</Text>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, {width: `${(step / 3) * 100}%`}]} />
        </View>
      </View>

      <Text style={styles.cardTitle}>
        {isRejected
          ? 'Update Your Host Application'
          : step === 1
            ? 'Topics & Introduction'
            : step === 2
              ? 'Set Your Calling Rate'
              : 'Safety & Privacy Pledge'}
      </Text>

      {localError && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{localError}</Text>
        </View>
      )}

      {step === 1 && (
        <>
          <Text style={styles.body}>
            Pick up to 4 topics you enjoy talking about and introduce yourself.
          </Text>

          <Text style={styles.fieldLabel}>Conversation Topics</Text>
          <View style={styles.chipsWrap}>
            {categories.map(category => {
              const selected = selectedCategoryIds.includes(category.id);
              return (
                <TouchableOpacity
                  key={category.id}
                  style={[styles.chip, selected && styles.chipSelected]}
                  onPress={() => toggleCategory(category.id)}>
                  <Text
                    style={[
                      styles.chipText,
                      selected && styles.chipTextSelected,
                    ]}>
                    {category.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.labelRow}>
            <Text style={styles.fieldLabel}>Short Intro</Text>
            <Text style={styles.counter}>{bio.length}/200</Text>
          </View>
          <TextInput
            style={[styles.input, styles.bioInput]}
            value={bio}
            onChangeText={setBio}
            placeholder="Friendly, good listener, love movies and late-night talks…"
            placeholderTextColor={Colors.textMuted}
            maxLength={200}
            multiline
            textAlignVertical="top"
          />

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={handleNextFromStep1}>
            <Text style={styles.primaryButtonText}>Continue</Text>
          </TouchableOpacity>
        </>
      )}

      {step === 2 && (
        <>
          <Text style={styles.body}>
            Choose how many coins per minute callers pay to talk with you.
          </Text>

          <View style={styles.quickRatesRow}>
            {QUICK_RATES.map(preset => {
              const active = rate === String(preset);
              return (
                <TouchableOpacity
                  key={preset}
                  onPress={() => setRate(String(preset))}
                  style={[styles.rateChip, active && styles.rateChipActive]}>
                  <Text
                    style={[
                      styles.rateChipText,
                      active && styles.rateChipTextActive,
                    ]}>
                    🪙 {preset}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.fieldLabel}>Custom Rate (coins / minute)</Text>
          <TextInput
            style={styles.input}
            value={rate}
            onChangeText={text => setRate(text.replace(/\D/g, ''))}
            keyboardType="number-pad"
            maxLength={5}
          />

          <Text style={styles.disclaimer}>
            Your proposed rate is reviewed by a moderator and only goes live after approval.
          </Text>

          <View style={styles.navRow}>
            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={() => setStep(1)}>
              <Text style={styles.secondaryButtonText}>Back</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.primaryButton, {flex: 1}]}
              onPress={handleNextFromStep2}>
              <Text style={styles.primaryButtonText}>Continue</Text>
            </TouchableOpacity>
          </View>
        </>
      )}

      {step === 3 && (
        <>
          <View style={styles.pledgeBox}>
            <Text style={styles.pledgeItem}>
              • 100% Audio Only — No camera or personal photos shared.
            </Text>
            <Text style={styles.pledgeItem}>
              • Zero tolerance for harassment, hate speech, or explicit content.
            </Text>
            <Text style={styles.pledgeItem}>
              • Never share personal phone numbers or off-platform contacts.
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => setAgreedToRules(v => !v)}
            style={styles.consentRow}>
            <View
              style={[
                styles.checkbox,
                agreedToRules && styles.checkboxChecked,
              ]}>
              {agreedToRules && <Text style={styles.checkmark}>✓</Text>}
            </View>
            <Text style={styles.consentText}>
              I confirm I am 18+ and agree to Connecto Host Safety Guidelines.
            </Text>
          </TouchableOpacity>

          <View style={styles.navRow}>
            <TouchableOpacity
              disabled={isSubmitting}
              style={styles.secondaryButton}
              onPress={() => setStep(2)}>
              <Text style={styles.secondaryButtonText}>Back</Text>
            </TouchableOpacity>
            <TouchableOpacity
              disabled={isSubmitting}
              style={[
                styles.primaryButton,
                {flex: 1},
                isSubmitting && {opacity: 0.6},
              ]}
              onPress={handleFinalSubmit}>
              {isSubmitting ? (
                <ActivityIndicator color={Colors.textPrimary} />
              ) : (
                <Text style={styles.primaryButtonText}>Submit Application</Text>
              )}
            </TouchableOpacity>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
  },
  progressHeader: {
    gap: 6,
  },
  stepLabel: {
    color: Colors.primaryLight,
    fontSize: 12,
    fontWeight: '700',
  },
  progressTrack: {
    height: 5,
    borderRadius: 3,
    backgroundColor: Colors.surfaceLight,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 3,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  body: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 19,
  },
  errorBox: {
    backgroundColor: Colors.errorContainer,
    borderWidth: 1,
    borderColor: Colors.busy,
    borderRadius: 10,
    padding: 10,
  },
  errorText: {
    color: Colors.onErrorContainer,
    fontSize: 12,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  counter: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  chipTextSelected: {
    color: Colors.textPrimary,
  },
  input: {
    backgroundColor: Colors.background,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: Colors.textPrimary,
    borderWidth: 1,
    borderColor: Colors.border,
    fontSize: 14,
  },
  bioInput: {
    minHeight: 88,
  },
  quickRatesRow: {
    flexDirection: 'row',
    gap: 8,
  },
  rateChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  rateChipActive: {
    borderColor: Colors.coins,
    backgroundColor: Colors.accentContainer,
  },
  rateChipText: {
    color: Colors.textSecondary,
    fontWeight: '700',
    fontSize: 13,
  },
  rateChipTextActive: {
    color: Colors.coins,
  },
  disclaimer: {
    fontSize: 12,
    color: Colors.textMuted,
    lineHeight: 17,
  },
  pledgeBox: {
    backgroundColor: Colors.background,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 8,
  },
  pledgeItem: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 4,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  checkmark: {
    color: Colors.textPrimary,
    fontWeight: '800',
    fontSize: 13,
  },
  consentText: {
    flex: 1,
    color: Colors.textPrimary,
    fontSize: 12,
    lineHeight: 17,
  },
  navRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  primaryButton: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryButton: {
    backgroundColor: Colors.surfaceLight,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
});
