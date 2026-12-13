import {
  ChannelProfileType,
  createAgoraRtcEngine,
  IRtcEngine,
  IRtcEngineEventHandler,
} from 'react-native-agora';

export interface AudioEngineCallbacks {
  onLocalJoined?: () => void;
  onRemoteJoined?: () => void;
  onRemoteLeft?: () => void;
  onError?: (message: string) => void;
}

export interface AudioEngineSession {
  isMockMode: boolean;
  setMuted: (muted: boolean) => void;
  setSpeaker: (enabled: boolean) => void;
  leaveAndDestroy: () => void;
}

/**
 * Unified Agora RTC + Mock Audio Engine adapter.
 * When backend returns a dev/mock Agora App ID (or `agoraToken` starts with `mock-`),
 * simulates channel join and remote peer audio locally so the full calling flow,
 * timers, and billing settlement can be tested end-to-end before live Agora keys are added.
 */
export function startAudioCallSession(
  agoraAppId: string,
  agoraToken: string,
  channelName: string,
  callbacks: AudioEngineCallbacks,
): AudioEngineSession {
  const isMock =
    !agoraAppId ||
    agoraAppId.startsWith('dev-') ||
    agoraAppId.startsWith('mock') ||
    !agoraToken ||
    agoraToken.startsWith('mock-');

  if (isMock) {
    const joinTimer = setTimeout(() => {
      callbacks.onLocalJoined?.();
    }, 350);

    const remoteTimer = setTimeout(() => {
      callbacks.onRemoteJoined?.();
    }, 1200);

    return {
      isMockMode: true,
      setMuted: () => {},
      setSpeaker: () => {},
      leaveAndDestroy: () => {
        clearTimeout(joinTimer);
        clearTimeout(remoteTimer);
      },
    };
  }

  let engine: IRtcEngine | null = null;
  let handler: IRtcEngineEventHandler | null = null;

  try {
    engine = createAgoraRtcEngine();
    engine.initialize({
      appId: agoraAppId,
      channelProfile: ChannelProfileType.ChannelProfileCommunication,
    });
    engine.enableAudio();
    engine.setEnableSpeakerphone(true);

    handler = {
      onJoinChannelSuccess: () => {
        callbacks.onLocalJoined?.();
      },
      onUserJoined: () => {
        callbacks.onRemoteJoined?.();
      },
      onUserOffline: () => {
        callbacks.onRemoteLeft?.();
      },
      onError: (_err, msg) => {
        callbacks.onError?.(msg || 'Audio connection error');
      },
    };

    engine.registerEventHandler(handler);
    engine.joinChannel(agoraToken, channelName, 0, {});
  } catch (err) {
    callbacks.onError?.(
      err instanceof Error ? err.message : 'Unable to start audio engine',
    );
  }

  return {
    isMockMode: false,
    setMuted: (muted: boolean) => {
      engine?.muteLocalAudioStream(muted);
    },
    setSpeaker: (enabled: boolean) => {
      engine?.setEnableSpeakerphone(enabled);
    },
    leaveAndDestroy: () => {
      if (!engine) return;
      try {
        if (handler) {
          engine.unregisterEventHandler(handler);
        }
        engine.leaveChannel();
        engine.release();
      } catch {
        // Ignore cleanup errors
      }
      engine = null;
    },
  };
}
