import React, {useEffect, useState} from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {sendOtp, verifyOtp, type AuthSession} from '../api/client';
import {Colors} from '../theme/colors';

interface AuthScreenProps {
  onAuthenticated: (session: AuthSession) => void;
}

export default function AuthScreen({onAuthenticated}: AuthScreenProps) {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = setTimeout(() => setResendSeconds(s => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendSeconds]);

  const cleanedPhone = phoneNumber.replace(/\D/g, '').slice(0, 10);
  const isPhoneValid = /^[6-9]\d{9}$/.test(cleanedPhone);
  const isOtpValid = otp.trim().length === 6;

  const handleSendOtp = async () => {
    if (!isPhoneValid || isLoading) return;
    setIsLoading(true);
    setError(null);
    try {
      await sendOtp(`+91${cleanedPhone}`);
      setOtpSent(true);
      setResendSeconds(30);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send OTP');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!isOtpValid || isLoading) return;
    setIsLoading(true);
    setError(null);
    try {
      const session = await verifyOtp(`+91${cleanedPhone}`, otp.trim());
      onAuthenticated(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid OTP. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.inner}>
        <View style={styles.brandBlock}>
          <View style={styles.logoBadge}>
            <Text style={styles.logoLetter}>C</Text>
          </View>
          <Text style={styles.brandTitle}>Connecto</Text>
          <Text style={styles.brandSubtitle}>
            Real voices. Real friendships. 100% audio & private.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            {otpSent ? 'Enter 6-Digit OTP' : 'Sign in with Mobile'}
          </Text>
          <Text style={styles.cardHint}>
            {otpSent
              ? `We sent a verification code to +91 ${cleanedPhone}`
              : 'No lengthy forms. Just your number to get started.'}
          </Text>

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {!otpSent ? (
            <>
              <View style={styles.phoneRow}>
                <View style={styles.countryPill}>
                  <Text style={styles.countryText}>+91</Text>
                </View>
                <TextInput
                  value={cleanedPhone}
                  onChangeText={text => setPhoneNumber(text.replace(/\D/g, '').slice(0, 10))}
                  placeholder="9876543210"
                  placeholderTextColor={Colors.textMuted}
                  keyboardType="phone-pad"
                  maxLength={10}
                  style={styles.phoneInput}
                />
              </View>

              <TouchableOpacity
                disabled={!isPhoneValid || isLoading}
                onPress={handleSendOtp}
                style={[
                  styles.primaryButton,
                  (!isPhoneValid || isLoading) && styles.disabledButton,
                ]}>
                {isLoading ? (
                  <ActivityIndicator color={Colors.textPrimary} />
                ) : (
                  <Text style={styles.primaryButtonText}>Send OTP</Text>
                )}
              </TouchableOpacity>
            </>
          ) : (
            <>
              <TextInput
                value={otp}
                onChangeText={text => setOtp(text.replace(/\D/g, '').slice(0, 6))}
                placeholder="123456"
                placeholderTextColor={Colors.textMuted}
                keyboardType="number-pad"
                maxLength={6}
                style={styles.otpInput}
              />

              {__DEV__ && (
                <Text style={styles.devHint}>
                  Dev OTP Adapter active: use code 123456
                </Text>
              )}

              <TouchableOpacity
                disabled={!isOtpValid || isLoading}
                onPress={handleVerifyOtp}
                style={[
                  styles.primaryButton,
                  (!isOtpValid || isLoading) && styles.disabledButton,
                ]}>
                {isLoading ? (
                  <ActivityIndicator color={Colors.textPrimary} />
                ) : (
                  <Text style={styles.primaryButtonText}>Verify & Continue</Text>
                )}
              </TouchableOpacity>

              <View style={styles.otpFooter}>
                <TouchableOpacity
                  onPress={() => {
                    setOtpSent(false);
                    setOtp('');
                    setError(null);
                  }}>
                  <Text style={styles.linkText}>Change number</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  disabled={resendSeconds > 0 || isLoading}
                  onPress={handleSendOtp}>
                  <Text
                    style={[
                      styles.linkText,
                      resendSeconds > 0 && {color: Colors.textMuted},
                    ]}>
                    {resendSeconds > 0 ? `Resend in ${resendSeconds}s` : 'Resend OTP'}
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>

        <Text style={styles.termsText}>
          By continuing, you confirm you are 18+ and agree to Connecto Community Guidelines.
        </Text>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  inner: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  brandBlock: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logoBadge: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  logoLetter: {
    fontSize: 32,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  brandTitle: {
    fontSize: 30,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.5,
  },
  brandSubtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 6,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 22,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  cardHint: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 4,
    marginBottom: 18,
  },
  errorBox: {
    backgroundColor: Colors.errorContainer,
    borderWidth: 1,
    borderColor: Colors.busy,
    borderRadius: 12,
    padding: 10,
    marginBottom: 14,
  },
  errorText: {
    color: Colors.onErrorContainer,
    fontSize: 13,
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  countryPill: {
    backgroundColor: Colors.surfaceLight,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  countryText: {
    color: Colors.textPrimary,
    fontWeight: '700',
    fontSize: 15,
  },
  phoneInput: {
    flex: 1,
    backgroundColor: Colors.surfaceLight,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: Colors.textPrimary,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  otpInput: {
    backgroundColor: Colors.surfaceLight,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: 8,
    textAlign: 'center',
    color: Colors.textPrimary,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 12,
  },
  devHint: {
    fontSize: 12,
    color: Colors.primaryLight,
    textAlign: 'center',
    marginBottom: 12,
  },
  primaryButton: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    minHeight: 50,
    justifyContent: 'center',
  },
  disabledButton: {
    opacity: 0.45,
  },
  primaryButtonText: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  otpFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  linkText: {
    color: Colors.primaryLight,
    fontSize: 13,
    fontWeight: '600',
  },
  termsText: {
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 22,
    lineHeight: 18,
  },
});
