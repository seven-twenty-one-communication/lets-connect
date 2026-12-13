import React, {useEffect, useRef, useState} from 'react';
import {
  PermissionsAndroid,
  Platform,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import ProfileAvatar from './ProfileAvatar';
import {
  confirmCallAudio,
  endCall,
  getCallStatus,
  type CallState,
  type CallToken,
  type DiscoverHost,
} from '../api/client';
import {
  startAudioCallSession,
  type AudioEngineSession,
} from '../services/audioEngine';
import {Colors} from '../theme/colors';

export interface CallCloseOutcome {
  wasConnected: boolean;
  callSessionId: string;
}

interface CallScreenProps {
  call: CallToken;
  host: DiscoverHost;
  isCaller?: boolean;
  onOpenSafety?: () => void;
  onClose: (outcome?: CallCloseOutcome) => void;
}

const terminalCallStates: CallState[] = [
  'COMPLETED',
  'REJECTED',
  'MISSED',
  'BUSY',
  'FAILED',
];

function callStateMessage(state: CallState): string {
  switch (state) {
    case 'REJECTED':
      return 'The listener could not take this call.';
    case 'MISSED':
      return 'No answer — 0 coins charged.';
    case 'BUSY':
      return 'The listener is busy on another call.';
    case 'FAILED':
      return 'The call could not be connected.';
    default:
      return 'The call has ended.';
  }
}

function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
    .toString()
    .padStart(2, '0');
  const remainder = (seconds % 60).toString().padStart(2, '0');
  return `${minutes}:${remainder}`;
}

export default function CallScreen({
  call,
  host,
  isCaller = true,
  onOpenSafety,
  onClose,
}: CallScreenProps) {
  const audioRef = useRef<AudioEngineSession | null>(null);
  const wasConnectedRef = useRef(false);
  const [callMessage, setCallMessage] = useState(
    isCaller ? 'Ringing listener…' : 'Connecting audio…',
  );
  const [error, setError] = useState<string | null>(null);
  const [isMockAudio, setIsMockAudio] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerEnabled, setIsSpeakerEnabled] = useState(true);
  const [isEnding, setIsEnding] = useState(false);
  const [isTerminal, setIsTerminal] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let pollTimeout: ReturnType<typeof setTimeout> | undefined;
    let connectedAt: number | null = null;
    let remoteJoined = false;
    let audioConfirmed = false;

    const markConnected = () => {
      if (connectedAt === null) {
        connectedAt = Date.now();
      }
      wasConnectedRef.current = true;
      setIsConnected(true);
      setCallMessage('Connected • Audio active');
    };

    const stopCall = (message: string) => {
      if (cancelled) return;
      setIsTerminal(true);
      setIsConnected(false);
      setCallMessage(message);
      audioRef.current?.leaveAndDestroy();
    };

    const tryConfirmAudio = async () => {
      if (!isCaller || !remoteJoined || audioConfirmed || cancelled) {
        return;
      }
      audioConfirmed = true;
      try {
        await confirmCallAudio(call.callSessionId);
        if (!cancelled) {
          markConnected();
        }
      } catch (err) {
        audioConfirmed = false;
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Unable to confirm call audio',
          );
        }
      }
    };

    const pollStatus = async () => {
      if (cancelled) return;
      try {
        const status = await getCallStatus(call.callSessionId);
        if (cancelled) return;
        if (terminalCallStates.includes(status.status)) {
          stopCall(callStateMessage(status.status));
          return;
        }
        if (status.status === 'CONNECTED') {
          markConnected();
        } else if (status.status === 'ACCEPTED') {
          setCallMessage('Connecting audio…');
          await tryConfirmAudio();
        }
      } catch {
        // Keep polling transiently if network blips
      }
      if (!cancelled) {
        pollTimeout = setTimeout(pollStatus, 2000);
      }
    };

    const init = async () => {
      if (Platform.OS === 'android') {
        try {
          const granted = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
          );
          if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
            setError('Microphone permission is required for audio calls.');
            return;
          }
        } catch {
          // Continue in simulator/dev
        }
      }
      if (cancelled) return;

      const session = startAudioCallSession(
        call.agoraAppId,
        call.agoraToken,
        call.channelName,
        {
          onLocalJoined: () => {
            if (!cancelled && !wasConnectedRef.current) {
              setCallMessage(isCaller ? 'Ringing listener…' : 'Waiting for caller…');
            }
          },
          onRemoteJoined: () => {
            remoteJoined = true;
            void tryConfirmAudio();
          },
          onRemoteLeft: () => {
            if (!cancelled) {
              stopCall('The other participant ended the call.');
            }
          },
          onError: msg => {
            if (!cancelled) {
              setError(msg);
            }
          },
        },
      );

      audioRef.current = session;
      setIsMockAudio(session.isMockMode);
      void pollStatus();
    };

    void init();

    const durationInterval = setInterval(() => {
      if (!cancelled && connectedAt !== null) {
        setDuration(Math.floor((Date.now() - connectedAt) / 1000));
      }
    }, 1000);

    return () => {
      cancelled = true;
      if (pollTimeout) clearTimeout(pollTimeout);
      clearInterval(durationInterval);
      audioRef.current?.leaveAndDestroy();
    };
  }, [call, isCaller]);

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    audioRef.current?.setMuted(nextMuted);
    setIsMuted(nextMuted);
  };

  const handleToggleSpeaker = () => {
    const nextSpeaker = !isSpeakerEnabled;
    audioRef.current?.setSpeaker(nextSpeaker);
    setIsSpeakerEnabled(nextSpeaker);
  };

  const handleHangup = async () => {
    if (isTerminal) {
      onClose({
        wasConnected: wasConnectedRef.current,
        callSessionId: call.callSessionId,
      });
      return;
    }
    setIsEnding(true);
    try {
      await endCall(call.callSessionId);
    } catch {
      // Idempotent close
    } finally {
      audioRef.current?.leaveAndDestroy();
      setIsEnding(false);
      onClose({
        wasConnected: wasConnectedRef.current,
        callSessionId: call.callSessionId,
      });
    }
  };

  const elapsedMinutes = Math.ceil(Math.max(1, duration) / 60);
  const estimatedCoins = isConnected ? elapsedMinutes * call.ratePerMinuteCoins : 0;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.background} />

      <View style={styles.topBar}>
        <View style={styles.ratePill}>
          <Text style={styles.rateText}>🪙 {call.ratePerMinuteCoins}/min</Text>
        </View>
        {isMockAudio && (
          <View style={styles.mockPill}>
            <Text style={styles.mockText}>Dev Audio Mode</Text>
          </View>
        )}
        {onOpenSafety && (
          <TouchableOpacity onPress={onOpenSafety} style={styles.safetyBtn}>
            <Text style={styles.safetyText}>Safety</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.centerContent}>
        <View
          style={[
            styles.pulseRing,
            isConnected && {borderColor: Colors.online},
          ]}>
          <ProfileAvatar
            nickname={host.nickname}
            avatarUrl={host.avatarUrl}
            size={110}
          />
        </View>

        <Text style={styles.peerName}>{host.nickname}</Text>

        <View
          style={[
            styles.statusBadge,
            isConnected && {backgroundColor: Colors.successContainer},
          ]}>
          <Text
            style={[
              styles.statusText,
              isConnected && {color: Colors.online},
            ]}>
            {callMessage}
          </Text>
        </View>

        <Text style={styles.timerText}>
          {isConnected ? formatDuration(duration) : '00:00'}
        </Text>

        {isConnected && isCaller && (
          <Text style={styles.costText}>
            Estimated usage: ~{estimatedCoins} coins
          </Text>
        )}

        {error && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}
      </View>

      <View style={styles.controlsRow}>
        <TouchableOpacity
          disabled={isTerminal}
          onPress={handleToggleMute}
          style={[styles.controlBtn, isMuted && styles.controlBtnActive]}>
          <Text style={styles.controlLabel}>{isMuted ? 'Unmute' : 'Mute'}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          disabled={isEnding}
          onPress={handleHangup}
          style={styles.endCallBtn}>
          <Text style={styles.endCallLabel}>
            {isTerminal ? 'Done' : isEnding ? 'Ending…' : 'End'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          disabled={isTerminal}
          onPress={handleToggleSpeaker}
          style={[
            styles.controlBtn,
            isSpeakerEnabled && styles.controlBtnActive,
          ]}>
          <Text style={styles.controlLabel}>
            {isSpeakerEnabled ? 'Speaker On' : 'Earpiece'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    justifyContent: 'space-between',
    padding: 24,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ratePill: {
    backgroundColor: Colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  rateText: {
    color: Colors.coins,
    fontWeight: '700',
    fontSize: 13,
  },
  mockPill: {
    backgroundColor: Colors.tertiaryContainer,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  mockText: {
    color: Colors.primaryLight,
    fontSize: 11,
    fontWeight: '700',
  },
  safetyBtn: {
    backgroundColor: Colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: Colors.busy,
  },
  safetyText: {
    color: Colors.busy,
    fontSize: 12,
    fontWeight: '700',
  },
  centerContent: {
    alignItems: 'center',
    gap: 14,
  },
  pulseRing: {
    padding: 12,
    borderRadius: 80,
    borderWidth: 2,
    borderColor: Colors.primary,
    backgroundColor: Colors.surface,
  },
  peerName: {
    fontSize: 28,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginTop: 8,
  },
  statusBadge: {
    backgroundColor: Colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 999,
  },
  statusText: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
  timerText: {
    fontSize: 44,
    fontWeight: '800',
    color: Colors.textPrimary,
    fontVariant: ['tabular-nums'],
    marginTop: 6,
  },
  costText: {
    fontSize: 13,
    color: Colors.coins,
    fontWeight: '600',
  },
  errorBox: {
    backgroundColor: Colors.errorContainer,
    borderRadius: 12,
    padding: 10,
    marginTop: 8,
  },
  errorText: {
    color: Colors.onErrorContainer,
    fontSize: 13,
    textAlign: 'center',
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingBottom: 16,
  },
  controlBtn: {
    backgroundColor: Colors.surface,
    width: 92,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  controlBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  controlLabel: {
    color: Colors.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  endCallBtn: {
    backgroundColor: Colors.busy,
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  endCallLabel: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '800',
  },
});
