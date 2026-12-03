import React, {useState} from 'react';
import {Image, StyleSheet, Text, View} from 'react-native';
import {Colors} from '../theme/colors';

interface ProfileAvatarProps {
  nickname: string;
  avatarUrl?: string;
  size?: number;
  showOnlineDot?: boolean;
  isOnline?: boolean;
  isOnCall?: boolean;
}

export default function ProfileAvatar({
  nickname,
  avatarUrl,
  size = 52,
  showOnlineDot = false,
  isOnline = false,
  isOnCall = false,
}: ProfileAvatarProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const initial = nickname.trim().charAt(0).toUpperCase() || '?';

  const dotColor = isOnCall
    ? Colors.busy
    : isOnline
      ? Colors.online
      : Colors.offline;

  return (
    <View style={{width: size, height: size}}>
      {avatarUrl && !imageFailed ? (
        <Image
          source={{uri: avatarUrl}}
          onError={() => setImageFailed(true)}
          style={[
            styles.avatarImage,
            {width: size, height: size, borderRadius: size / 2},
          ]}
        />
      ) : (
        <View
          style={[
            styles.avatarFallback,
            {width: size, height: size, borderRadius: size / 2},
          ]}>
          <Text style={[styles.avatarFallbackText, {fontSize: size * 0.4}]}>
            {initial}
          </Text>
        </View>
      )}
      {showOnlineDot && (
        <View
          style={[
            styles.statusDot,
            {
              backgroundColor: dotColor,
              width: Math.max(12, size * 0.24),
              height: Math.max(12, size * 0.24),
              borderRadius: Math.max(6, size * 0.12),
            },
          ]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  avatarImage: {
    backgroundColor: Colors.surfaceLight,
  },
  avatarFallback: {
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarFallbackText: {
    color: Colors.textPrimary,
    fontWeight: '700',
  },
  statusDot: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    borderWidth: 2,
    borderColor: Colors.surface,
  },
});
