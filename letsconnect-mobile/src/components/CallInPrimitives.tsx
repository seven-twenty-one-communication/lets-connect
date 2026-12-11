import React from 'react';
import {
  Image,
  ImageSourcePropType,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import {Colors} from '../theme/colors';
import {useResponsive} from '../theme/responsive';

export function CircleButton({
  label,
  symbol,
  active,
  danger,
  onPress,
}: {
  label: string;
  symbol: string;
  active?: boolean;
  danger?: boolean;
  onPress?: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={styles.controlButton}>
      <View
        style={[
          styles.controlCircle,
          active && styles.controlCircleActive,
          danger && styles.controlCircleDanger,
        ]}>
        <Text style={[styles.controlSymbol, danger && styles.controlSymbolDanger]}>{symbol}</Text>
      </View>
      <Text style={styles.controlLabel}>{label}</Text>
    </Pressable>
  );
}

export function Avatar({
  uri,
  size,
  online,
  border = true,
}: {
  uri?: string | ImageSourcePropType;
  size: number;
  online?: boolean;
  border?: boolean;
}) {
  const fallback = 'https://i.pravatar.cc/300';
  const [imageFailed, setImageFailed] = React.useState(false);
  return (
    <View
      style={[
        styles.avatarFrame,
        {width: size, height: size, borderRadius: size / 2},
        border && styles.avatarBorder,
      ]}>
      {!uri || imageFailed ? (
        <View style={[styles.avatarFallback, {borderRadius: size / 2}]}>
          <Text style={[styles.avatarFallbackText, {fontSize: Math.max(12, size * 0.32)}]}>C</Text>
        </View>
      ) : (
        <Image
          accessibilityIgnoresInvertColors
          source={typeof uri === 'string' ? {uri: uri || fallback} : uri}
          onError={() => setImageFailed(true)}
          style={{width: '100%', height: '100%', borderRadius: size / 2}}
          resizeMode="cover"
        />
      )}
      {online !== undefined && (
        <View
          accessibilityLabel={online ? 'Online' : 'Offline'}
          style={[styles.presence, {backgroundColor: online ? Colors.success : Colors.offline}]}
        />
      )}
    </View>
  );
}

export function Pill({
  label,
  active,
  accent,
  onPress,
}: {
  label: string;
  active?: boolean;
  accent?: boolean;
  onPress?: () => void;
}) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityState={{selected: !!active}}
      onPress={onPress}
      style={[
        styles.pill,
        active && styles.pillActive,
        accent && styles.pillAccent,
      ]}>
      <Text
        style={[
          styles.pillText,
          accent && styles.pillTextOnAccent,
          !accent && active && styles.pillTextOnPrimary,
        ]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

export function Header({
  title,
  subtitle,
  onBack,
  right,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: React.ReactNode;
}) {
  const {contentWidth} = useResponsive();
  return (
    <View style={[styles.header, {maxWidth: contentWidth, width: '100%', alignSelf: 'center'}]}>
      {onBack ? (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={onBack}
          style={styles.backButton}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.headerSpacer} />
      )}
      <View style={styles.headerTitleWrap}>
        {subtitle && <Text style={styles.headerSubtitle}>{subtitle}</Text>}
        <Text style={styles.headerTitle}>{title}</Text>
      </View>
      <View style={styles.headerRight}>{right}</View>
    </View>
  );
}

export function PrimaryButton({
  label,
  onPress,
  style,
  disabled,
}: {
  label: string;
  onPress?: () => void;
  style?: ViewStyle;
  disabled?: boolean;
}) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityState={{disabled: !!disabled}}
      disabled={disabled}
      onPress={onPress}
      activeOpacity={0.85}
      style={[styles.primaryButton, disabled && styles.disabledButton, style]}>
      <Text style={styles.primaryButtonText}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  avatarFrame: {overflow: 'visible'},
  avatarBorder: {borderWidth: 2, borderColor: Colors.secondary},
  avatarFallback: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.tertiary,
  },
  avatarFallbackText: {color: Colors.onPrimary, fontWeight: '800'},
  presence: {
    position: 'absolute',
    right: 0,
    bottom: 2,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.surface,
  },
  pill: {
    minHeight: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceLow,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  pillActive: {backgroundColor: Colors.primary, borderColor: Colors.primary},
  pillAccent: {backgroundColor: Colors.accent, borderColor: Colors.accent},
  pillText: {color: Colors.textSecondary, fontSize: 12, fontWeight: '700'},
  pillTextOnPrimary: {color: Colors.onPrimary},
  pillTextOnAccent: {color: Colors.onAccent},
  header: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerSpacer: {width: 40},
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceHigh,
  },
  backText: {color: Colors.textPrimary, fontSize: 22, lineHeight: 24},
  headerTitleWrap: {flex: 1, alignItems: 'center'},
  headerSubtitle: {color: Colors.textSecondary, fontSize: 11, marginBottom: 2},
  headerTitle: {color: Colors.textPrimary, fontSize: 20, fontWeight: '800'},
  headerRight: {minWidth: 40, alignItems: 'flex-end', flexShrink: 0},
  primaryButton: {
    minHeight: 52,
    borderRadius: 26,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  disabledButton: {opacity: 0.45},
  primaryButtonText: {color: Colors.onPrimary, fontSize: 15, fontWeight: '800'},
  controlButton: {alignItems: 'center', gap: 8},
  controlCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceHigh,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  controlCircleActive: {backgroundColor: Colors.secondaryContainer},
  controlCircleDanger: {backgroundColor: Colors.error},
  controlSymbol: {color: Colors.textPrimary, fontSize: 20, fontWeight: '800'},
  controlSymbolDanger: {color: Colors.onPrimary},
  controlLabel: {color: Colors.textSecondary, fontSize: 12, fontWeight: '700'},
});
