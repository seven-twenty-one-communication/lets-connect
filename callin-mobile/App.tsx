import React, {useEffect, useState} from 'react';
import {ActivityIndicator, StatusBar, Text, TouchableOpacity, View} from 'react-native';
import {NavigationContainer, DefaultTheme} from '@react-navigation/native';
import {createStackNavigator} from '@react-navigation/stack';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';
import {Colors} from './src/theme/colors';
import {PrivacyProvider} from './src/privacy/PrivacyContext';
import {restoreSession} from './src/api/client';
import {
  ActiveVoiceCallScreen,
  BecomeAHostScreen,
  ChatConversationScreen,
  ChatsScreen,
  EditProfileScreen,
  ExploreScreen,
  HostDashboardScreen,
  HostEarningsScreen,
  HostWithdrawalScreen,
  IncomingCallScreen,
  LiveVoiceRoomScreen,
  LoginScreen,
  OutgoingCallScreen,
  PersonProfileScreen,
  PreviewGalleryScreen,
  RandomVoiceMatchingScreen,
  RecentCallsScreen,
  SettingsSafetyScreen,
  UserProfileScreen,
  VoiceRoomsScreen,
  WalletRechargeScreen,
} from './src/screens/CallInScreens';

export type ProfileTargetParams = {userId: string; nickname?: string};

export type RootStackParamList = {
  Login: undefined;
  PreviewGallery: undefined;
  Explore: undefined;
  Wallet: undefined;
  Chats: undefined;
  Chat: ProfileTargetParams;
  UserProfile: undefined;
  EditProfile: undefined;
  PersonProfile: ProfileTargetParams;
  RandomMatch: undefined;
  OutgoingCall: ProfileTargetParams;
  IncomingCall: undefined;
  ActiveCall: undefined;
  RecentCalls: undefined;
  VoiceRooms: undefined;
  LiveRoom: undefined;
  BecomeHost: undefined;
  HostDashboard: undefined;
  HostEarnings: undefined;
  HostWithdrawal: undefined;
  Settings: undefined;
};

const Stack = createStackNavigator<RootStackParamList>();

const NavigationTheme = {
  ...DefaultTheme,
  dark: true,
  colors: {
    ...DefaultTheme.colors,
    primary: Colors.primary,
    background: Colors.background,
    card: Colors.surface,
    text: Colors.textPrimary,
    border: Colors.border,
    notification: Colors.error,
  },
};

export default function App(): React.JSX.Element {
  const [startupState, setStartupState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [initialRoute, setInitialRoute] = useState<keyof RootStackParamList>('Login');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;
    setStartupState('loading');
    restoreSession()
      .then(hasSession => {
        if (!active) return;
        setInitialRoute(
          hasSession ? 'Explore' : __DEV__ ? 'PreviewGallery' : 'Login',
        );
        setStartupState('ready');
      })
      .catch(() => {
        if (active) setStartupState('error');
      });
    return () => {
      active = false;
    };
  }, [retryCount]);

  return (
    <SafeAreaProvider>
      <PrivacyProvider>
      <StatusBar
        translucent={false}
        backgroundColor={Colors.background}
        barStyle="light-content"
      />
      {startupState === 'error' ? (
        <SafeAreaView
          style={{
            flex: 1,
            backgroundColor: Colors.background,
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
          }}>
          <Text style={{color: Colors.textPrimary, fontSize: 18, fontWeight: '700'}}>
            Could not restore your session
          </Text>
          <Text style={{color: Colors.textSecondary, marginTop: 8, textAlign: 'center'}}>
            Check your connection and try again.
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => setRetryCount(count => count + 1)}
            style={{marginTop: 20, padding: 12}}>
            <Text style={{color: Colors.primaryLight, fontWeight: '700'}}>Retry</Text>
          </TouchableOpacity>
        </SafeAreaView>
      ) : startupState === 'loading' ? (
        <View
          style={{
            flex: 1,
            backgroundColor: Colors.background,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <ActivityIndicator color={Colors.primary} />
        </View>
      ) : (
        <NavigationContainer theme={NavigationTheme}>
          <SafeAreaView style={{flex: 1, backgroundColor: Colors.background}}>
            <Stack.Navigator
              initialRouteName={initialRoute}
              screenOptions={{
                headerShown: false,
                animationEnabled: true,
              }}>
              <Stack.Screen name="PreviewGallery" component={PreviewGalleryScreen} />
              <Stack.Screen name="Login" component={LoginScreen} />
              <Stack.Screen name="Explore" component={ExploreScreen} />
              <Stack.Screen name="Wallet" component={WalletRechargeScreen} />
              <Stack.Screen name="Chats" component={ChatsScreen} />
              <Stack.Screen name="Chat" component={ChatConversationScreen} />
              <Stack.Screen name="UserProfile" component={UserProfileScreen} />
              <Stack.Screen name="EditProfile" component={EditProfileScreen} />
              <Stack.Screen name="PersonProfile" component={PersonProfileScreen} />
              <Stack.Screen name="RandomMatch" component={RandomVoiceMatchingScreen} />
              <Stack.Screen name="OutgoingCall" component={OutgoingCallScreen} />
              <Stack.Screen name="IncomingCall" component={IncomingCallScreen} />
              <Stack.Screen name="ActiveCall" component={ActiveVoiceCallScreen} />
              <Stack.Screen name="RecentCalls" component={RecentCallsScreen} />
              <Stack.Screen name="VoiceRooms" component={VoiceRoomsScreen} />
              <Stack.Screen name="LiveRoom" component={LiveVoiceRoomScreen} />
              <Stack.Screen name="BecomeHost" component={BecomeAHostScreen} />
              <Stack.Screen name="HostDashboard" component={HostDashboardScreen} />
              <Stack.Screen name="HostEarnings" component={HostEarningsScreen} />
              <Stack.Screen name="HostWithdrawal" component={HostWithdrawalScreen} />
              <Stack.Screen name="Settings" component={SettingsSafetyScreen} />
            </Stack.Navigator>
          </SafeAreaView>
        </NavigationContainer>
      )}
      </PrivacyProvider>
    </SafeAreaProvider>
  );
}
