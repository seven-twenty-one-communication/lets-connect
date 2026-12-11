import React, {useEffect, useState} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Alert,
  Modal,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

type ConceptId = 'A' | 'B' | 'C';
type TabId = 'Home' | 'Chats' | 'Wallet' | 'Expert' | 'Profile';

const concepts = {
  A: {
    name: 'Youthful Social',
    subtitle: 'Warm, energetic, instantly social',
    bg: '#FFF9F5',
    surface: '#FFFFFF',
    ink: '#17152A',
    muted: '#77738A',
    primary: '#FF6B9E',
    secondary: '#6C63FF',
    online: '#20C997',
    border: '#F0E9E7',
  },
  B: {
    name: 'Premium Minimal',
    subtitle: 'Quiet luxury with precise hierarchy',
    bg: '#F5F3ED',
    surface: '#FEFDF9',
    ink: '#18201D',
    muted: '#747A75',
    primary: '#B68A55',
    secondary: '#315C51',
    online: '#4D806F',
    border: '#E2DED3',
  },
  C: {
    name: 'Audio-First Social',
    subtitle: 'Live, visual, voice-led discovery',
    bg: '#09111F',
    surface: '#142238',
    ink: '#F7FAFF',
    muted: '#A6B2C5',
    primary: '#22D3A5',
    secondary: '#7C8CFF',
    online: '#50E5B5',
    border: '#263751',
  },
};

const people = [
  {name: 'Ananya', age: '24', lang: 'Hindi • English', topic: 'Life & advice', rate: 18, status: 'Online', avatar: '#FF9AC2', icon: 'A'},
  {name: 'Kabir', age: '27', lang: 'Hindi • Punjabi', topic: 'Music', rate: 22, status: 'Available', avatar: '#6C63FF', icon: 'K'},
  {name: 'Meera', age: '29', lang: 'English • Tamil', topic: 'Career', rate: 26, status: 'Online', avatar: '#20C997', icon: 'M'},
  {name: 'Arjun', age: '25', lang: 'Hindi • English', topic: 'Gaming', rate: 15, status: 'Available', avatar: '#FFB454', icon: 'A'},
];

export default function ConceptPreview() {
  const [concept, setConcept] = useState<ConceptId>('A');
  const [tab, setTab] = useState<TabId>('Home');
  const [auth, setAuth] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [profileOpen, setProfileOpen] = useState<(typeof people)[0] | null>(null);
  const [callOpen, setCallOpen] = useState(false);
  const [callPhase, setCallPhase] = useState<'confirm' | 'ringing' | 'active' | 'reconnecting' | 'summary'>('confirm');
  const [callPerson, setCallPerson] = useState<(typeof people)[0] | null>(null);
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(false);
  const [walletOpen, setWalletOpen] = useState(false);
  const [walletBalance, setWalletBalance] = useState(420);
  const [walletActivity, setWalletActivity] = useState('Mock call charge · -₹54');
  const [resumeCallAfterWallet, setResumeCallAfterWallet] = useState(false);
  const [safetyOpen, setSafetyOpen] = useState(false);
  const [safetyAction, setSafetyAction] = useState<'Report' | 'Block' | null>(null);
  const [expertStatus, setExpertStatus] = useState<'None' | 'Pending' | 'Changes requested' | 'Approved' | 'Rejected'>('None');
  const [online, setOnline] = useState(false);
  const c = concepts[concept];

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem('letsconnect-prototype-session')
      .then(value => {
        if (active) {
          setAuth(value === 'active');
        }
      })
      .catch(error => {
        console.error('Failed to restore prototype session', error);
        Alert.alert('Session unavailable', 'You can continue by signing in again.');
      })
      .finally(() => {
        if (active) {
          setAuthReady(true);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const completeAuth = async () => {
    try {
      await AsyncStorage.setItem('letsconnect-prototype-session', 'active');
      setAuth(true);
    } catch (error) {
      console.error('Failed to save prototype session', error);
      Alert.alert('Could not save session', 'Please try completing sign-in again.');
    }
  };

  const logout = async () => {
    try {
      await AsyncStorage.removeItem('letsconnect-prototype-session');
      setAuth(false);
    } catch (error) {
      console.error('Failed to clear prototype session', error);
      Alert.alert('Could not log out', 'Please try again.');
    }
  };

  if (!authReady) {
    return (
      <SafeAreaView style={[styles.auth, {backgroundColor: c.bg}]}>
        <StatusBar barStyle={concept === 'C' ? 'light-content' : 'dark-content'} />
        <Text style={[styles.brandTag, {color: c.muted, textAlign: 'center', marginTop: 40}]}>Restoring your session…</Text>
      </SafeAreaView>
    );
  }

  if (!auth) {
    return <AuthFlow concept={concept} c={c} onConceptChange={setConcept} onComplete={completeAuth} />;
  }

  return (
    <SafeAreaView style={[styles.app, {backgroundColor: c.bg}]}>
      <StatusBar barStyle={concept === 'C' ? 'light-content' : 'dark-content'} />
      <View style={styles.topbar}>
        <View>
          <Text style={[styles.eyebrow, {color: c.muted}]}>
            {tab === 'Home' ? 'GOOD EVENING' : tab.toUpperCase()}
          </Text>
          <Text style={[styles.screenTitle, {color: c.ink}]}>
            {tab === 'Home' ? 'Who do you want to talk to?' : tab}
          </Text>
        </View>
        <TouchableOpacity onPress={() => setWalletOpen(true)} style={[styles.wallet, {backgroundColor: c.surface, borderColor: c.border}]}>
          <Text style={{color: c.primary, fontWeight: '800'}}>₹ {walletBalance}</Text>
        </TouchableOpacity>
      </View>

      <ConceptSwitch selected={concept} onChange={setConcept} c={c} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        {tab === 'Home' && (
          <HomeView concept={concept} c={c} onProfile={setProfileOpen} />
        )}
        {tab === 'Chats' && <ChatsView c={c} />}
        {tab === 'Wallet' && (
          <WalletView
            c={c}
            balance={walletBalance}
            onBalanceChange={setWalletBalance}
            activity={walletActivity}
            onActivityChange={setWalletActivity}
            onTopUpComplete={() => {
              if (resumeCallAfterWallet) {
                setTab('Home');
                setCallPhase('confirm');
                setCallOpen(true);
                setResumeCallAfterWallet(false);
              }
            }}
          />
        )}
        {tab === 'Expert' && (
          <ExpertView
            c={c}
            status={expertStatus}
            online={online}
            onStatus={setExpertStatus}
            onOnline={setOnline}
          />
        )}
        {tab === 'Profile' && <ProfileView c={c} onLogout={logout} />}
      </ScrollView>

      <View style={[styles.tabBar, {backgroundColor: c.surface, borderTopColor: c.border}]}>
        {(['Home', 'Chats', 'Wallet', 'Expert', 'Profile'] as TabId[]).map(item => (
          <TouchableOpacity key={item} onPress={() => setTab(item)} style={styles.tabItem}>
            <View style={[
              styles.tabIcon,
              tab === item && {backgroundColor: concept === 'C' ? c.primary + '22' : c.primary},
            ]}>
              <Text style={[styles.tabIconText, {color: tab === item ? (concept === 'C' ? c.primary : '#FFFFFF') : c.muted}]}>
                {item[0]}
              </Text>
            </View>
            <Text style={[styles.tabLabel, {color: tab === item ? c.primary : c.muted}]}>{item}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Modal visible={!!profileOpen} transparent animationType="slide" onRequestClose={() => setProfileOpen(null)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.profileSheet, {backgroundColor: c.surface}]}>
            {profileOpen && (
              <>
                <View style={[styles.avatarLarge, {backgroundColor: profileOpen.avatar}]}>
                  <Text style={styles.avatarLargeText}>{profileOpen.icon}</Text>
                  <View style={[styles.presenceDot, {backgroundColor: c.online, borderColor: c.surface}]} />
                </View>
                <Text style={[styles.profileName, {color: c.ink}]}>{profileOpen.name}, {profileOpen.age}</Text>
                <Text style={[styles.profileMeta, {color: c.muted}]}>{profileOpen.topic} • {profileOpen.lang}</Text>
                <Text style={[styles.profileMeta, {color: c.online, fontWeight: '700'}]}>{profileOpen.status} for voice calls</Text>
                <Text style={[styles.profileBio, {color: c.ink}]}>I enjoy thoughtful conversations, late-night music, and helping people feel heard.</Text>
                <View style={[styles.rateBox, {backgroundColor: c.bg}]}>
                  <Text style={[styles.rateLabel, {color: c.muted}]}>Voice call rate</Text>
                  <Text style={[styles.rateValue, {color: c.ink}]}>₹ {profileOpen.rate}<Text style={{fontSize: 13}}> / min</Text></Text>
                </View>
                <TouchableOpacity
                  onPress={() => {
                    setCallPerson(profileOpen);
                    setCallPhase('confirm');
                    setProfileOpen(null);
                    setCallOpen(true);
                  }}
                  style={[styles.primaryButton, {backgroundColor: c.primary, width: '100%'}]}>
                  <Text style={styles.primaryButtonText}>Continue to call</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => {setProfileOpen(null); setTab('Chats');}} style={[styles.secondaryButton, {borderColor: c.border, width: '100%'}]}>
                  <Text style={{color: c.ink, fontWeight: '700'}}>Open chat</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setProfileOpen(null)} style={styles.textButton}>
                  <Text style={{color: c.muted, fontWeight: '700'}}>Maybe later</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setSafetyOpen(true)} style={styles.textButton}>
                  <Text style={{color: c.muted, fontWeight: '700'}}>Report or block</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>

      <Modal visible={safetyOpen} transparent animationType="fade" onRequestClose={() => {setSafetyOpen(false); setSafetyAction(null);}}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.profileSheet, {backgroundColor: c.surface}]}>
            <Text style={[styles.cardTitle, {color: c.ink}]}>{safetyAction ? `Confirm ${safetyAction.toLowerCase()}` : 'Safety options'}</Text>
            <Text style={[styles.profileMeta, {color: c.muted, textAlign: 'center'}]}>
              {safetyAction
                ? `${profileOpen?.name || 'This person'} will be ${safetyAction === 'Block' ? 'blocked from contacting you' : 'reported to the moderation team'} in this mock.`
                : `Choose an action for ${profileOpen?.name || 'this person'}.`}
            </Text>
            {safetyAction ? (
              <TouchableOpacity onPress={() => {setSafetyOpen(false); setSafetyAction(null); setProfileOpen(null);}} style={[styles.primaryButton, {backgroundColor: c.primary, width: '100%'}]}>
                <Text style={styles.primaryButtonText}>Confirm {safetyAction.toLowerCase()}</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.stepActions}>
                <TouchableOpacity onPress={() => setSafetyAction('Report')} style={[styles.secondaryButton, {borderColor: c.border, flex: 1}]}>
                  <Text style={{color: c.ink, fontWeight: '700'}}>Report</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setSafetyAction('Block')} style={[styles.primaryButton, {backgroundColor: '#D83B55', flex: 1}]}>
                  <Text style={styles.primaryButtonText}>Block</Text>
                </TouchableOpacity>
              </View>
            )}
            <TouchableOpacity onPress={() => {setSafetyOpen(false); setSafetyAction(null);}} style={styles.textButton}>
              <Text style={{color: c.muted, fontWeight: '700'}}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={callOpen} transparent={false} animationType="fade" onRequestClose={() => setCallOpen(false)}>
        {callPhase === 'confirm' ? (
          <View style={[styles.callScreen, {backgroundColor: c.bg, justifyContent: 'center', paddingHorizontal: 24}]}>
            <Text style={[styles.cardTitle, {color: c.ink}]}>Before you call</Text>
            <Text style={[styles.profileMeta, {color: c.muted, textAlign: 'center'}]}>
              {callPerson?.name || 'Expert'} is {callPerson?.status.toLowerCase() || 'available'}.
            </Text>
            <View style={[styles.rateBox, {backgroundColor: c.surface, borderColor: c.border, borderWidth: 1}]}>
              <Text style={[styles.rateLabel, {color: c.muted}]}>Call rate</Text>
              <Text style={[styles.rateValue, {color: c.ink}]}>₹ {callPerson?.rate || 0}<Text style={{fontSize: 13}}> / min</Text></Text>
              <Text style={[styles.profileMeta, {color: c.muted}]}>Wallet balance ₹420</Text>
            </View>
            <Text style={[styles.profileMeta, {color: c.muted, textAlign: 'center', marginTop: 16}]}>
              No charge while the phone is ringing. This prototype does not move real money.
            </Text>
            <TouchableOpacity onPress={() => setCallPhase('ringing')} style={[styles.primaryButton, {backgroundColor: c.primary, width: '100%'}]}>
              <Text style={styles.primaryButtonText}>Start voice call</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => {setResumeCallAfterWallet(true); setCallOpen(false); setTab('Wallet');}} style={styles.textButton}>
              <Text style={{color: c.muted, fontWeight: '700'}}>Add money to wallet</Text>
            </TouchableOpacity>
          </View>
        ) : callPhase === 'summary' ? (
          <View style={[styles.callScreen, {backgroundColor: c.bg, justifyContent: 'center', paddingHorizontal: 24}]}>
            <Text style={{fontSize: 48}}>✓</Text>
            <Text style={[styles.cardTitle, {color: c.ink, marginTop: 12}]}>Call ended</Text>
            <Text style={[styles.profileMeta, {color: c.muted}]}>{callPerson?.name || 'Expert'} · prototype call</Text>
            <Text style={[styles.profileBio, {color: c.muted}]}>Ringing and failed calls are never charged. The mock wallet balance is unchanged.</Text>
            <TouchableOpacity onPress={() => setCallOpen(false)} style={[styles.primaryButton, {backgroundColor: c.primary, width: '100%'}]}>
              <Text style={styles.primaryButtonText}>Back to discovery</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={[styles.callScreen, {backgroundColor: c.secondary}]}>
            <Text style={[styles.callStatus, {color: '#FFFFFF'}]}>
              {callPhase === 'ringing' ? 'RINGING · NOT CHARGED' : callPhase === 'reconnecting' ? 'RECONNECTING' : 'CONNECTED'}
            </Text>
            <View style={[styles.callAvatar, {backgroundColor: '#FFFFFF22', borderColor: '#FFFFFF55'}]}>
              <Text style={styles.callAvatarText}>{callPerson?.icon || 'A'}</Text>
            </View>
            <Text style={styles.callName}>{callPerson?.name || 'Ananya'}</Text>
            <Text style={styles.callTimer}>{callPhase === 'ringing' ? 'Waiting for answer' : '00:12 · connected time'}</Text>
            {callPhase === 'ringing' ? (
              <TouchableOpacity onPress={() => setCallPhase('active')} style={[styles.primaryButton, {backgroundColor: '#FFFFFF', paddingHorizontal: 28, marginTop: 48}]}>
                <Text style={{color: c.secondary, fontSize: 15, fontWeight: '800'}}>Simulate answer</Text>
              </TouchableOpacity>
            ) : callPhase === 'reconnecting' ? (
              <TouchableOpacity onPress={() => setCallPhase('active')} style={[styles.primaryButton, {backgroundColor: '#FFFFFF', paddingHorizontal: 28, marginTop: 48}]}>
                <Text style={{color: c.secondary, fontSize: 15, fontWeight: '800'}}>Reconnect</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.callControls}>
                <TouchableOpacity onPress={() => setMuted(!muted)} style={styles.callControl}>
                  <View style={[styles.callControlButton, muted && {backgroundColor: c.primary}]}><Text style={{color: '#FFFFFF', fontWeight: '800'}}>M</Text></View>
                  <Text style={styles.callControlText}>{muted ? 'Unmute' : 'Mute'}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setSpeaker(!speaker)} style={styles.callControl}>
                  <View style={[styles.callControlButton, speaker && {backgroundColor: c.primary}]}><Text style={{color: '#FFFFFF', fontWeight: '800'}}>S</Text></View>
                  <Text style={styles.callControlText}>{speaker ? 'Speaker on' : 'Speaker'}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setCallPhase('reconnecting')} style={styles.callControl}>
                  <View style={styles.callControlButton}><Text style={{color: '#FFFFFF', fontWeight: '800'}}>↻</Text></View>
                  <Text style={styles.callControlText}>Network</Text>
                </TouchableOpacity>
              </View>
            )}
            <TouchableOpacity onPress={() => setCallPhase(callPhase === 'ringing' ? 'summary' : 'summary')} style={styles.endCall}>
              <Text style={styles.endCallText}>{callPhase === 'ringing' ? 'Cancel' : 'End call'}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setCallPhase('summary')} style={styles.textButton}>
              <Text style={{color: '#FFFFFFCC', fontWeight: '700'}}>Finish prototype call</Text>
            </TouchableOpacity>
          </View>
        )}
      </Modal>

      <Modal visible={walletOpen} transparent animationType="slide" onRequestClose={() => setWalletOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.profileSheet, {backgroundColor: c.surface}]}>
            <Text style={[styles.cardTitle, {color: c.ink}]}>Wallet balance · mock</Text>
            <Text style={[styles.walletAmount, {color: c.ink}]}>₹{walletBalance}</Text>
            <Text style={[styles.profileMeta, {color: c.muted}]}>No real money is processed.</Text>
            <TouchableOpacity onPress={() => {setWalletOpen(false); setTab('Wallet');}} style={[styles.primaryButton, {backgroundColor: c.primary, width: '100%'}]}>
              <Text style={styles.primaryButtonText}>Open wallet</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function AuthFlow({
  concept,
  c,
  onConceptChange,
  onComplete,
}: {
  concept: ConceptId;
  c: (typeof concepts)[ConceptId];
  onConceptChange: (id: ConceptId) => void;
  onComplete: () => void;
}) {
  const [step, setStep] = useState<'welcome' | 'phone' | 'otp' | 'name' | 'avatar' | 'interests' | 'languages'>('welcome');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState<'female' | 'male'>('female');
  const [interests, setInterests] = useState<string[]>([]);
  const [languages, setLanguages] = useState<string[]>([]);
  const [error, setError] = useState('');
  const stepIndex = ['welcome', 'phone', 'otp', 'name', 'avatar', 'interests', 'languages'].indexOf(step) + 1;
  const interestsList = ['Relationships', 'Career', 'Music', 'Gaming', 'Wellness', 'Everyday chat'];
  const languagesList = ['Hindi', 'English', 'Tamil', 'Telugu', 'Bengali', 'Marathi'];

  const toggle = (items: string[], value: string, update: (next: string[]) => void) => {
    update(items.includes(value) ? items.filter(item => item !== value) : [...items, value]);
  };

  const advance = () => {
    setError('');
    if (step === 'welcome') {
      setStep('phone');
    } else if (step === 'phone') {
      if (phone.replace(/\D/g, '').length !== 10) {
        setError('Enter a 10-digit mobile number.');
        return;
      }
      setStep('otp');
    } else if (step === 'otp') {
      if (code !== '123456') {
        setError('Use the prototype code 123456.');
        return;
      }
      setStep('name');
    } else if (step === 'name') {
      if (!name.trim()) {
        setError('Add a display name to continue.');
        return;
      }
      setStep('avatar');
    } else if (step === 'avatar') {
      setStep('interests');
    } else if (step === 'interests') {
      setStep('languages');
    } else {
      onComplete();
    }
  };

  const title = {
    welcome: 'Find someone to talk to.',
    phone: 'Good conversations start here.',
    otp: 'Verify your number',
    name: 'What should we call you?',
    avatar: 'Choose your avatar',
    interests: 'What do you enjoy talking about?',
    languages: 'Which languages feel natural?',
  }[step];

  return (
    <SafeAreaView style={[styles.auth, {backgroundColor: c.bg}]}>
      <StatusBar barStyle={concept === 'C' ? 'light-content' : 'dark-content'} />
      <ConceptSwitch selected={concept} onChange={onConceptChange} c={c} />
      <ScrollView contentContainerStyle={styles.authContent} keyboardShouldPersistTaps="handled">
        <View style={styles.authHero}>
          <View style={[styles.brandMark, {backgroundColor: c.primary}]}>
            <Text style={styles.brandMarkText}>LC</Text>
          </View>
          <Text style={[styles.brandName, {color: c.ink}]}>LetsConnect</Text>
          <Text style={[styles.brandTag, {color: c.muted}]}>Good conversations find you here.</Text>
        </View>
        <View style={[styles.authCard, {backgroundColor: c.surface, borderColor: c.border}]}>
          <Text style={[styles.eyebrow, {color: c.muted}]}>STEP {stepIndex} OF 7</Text>
          <Text style={[styles.cardTitle, {color: c.ink, marginTop: 6}]}>{title}</Text>
          {step === 'welcome' && (
            <View style={styles.welcomeBenefits}>
              {['Discover people who are available now', 'See the rate before you call', 'Choose the topics and languages you enjoy'].map((item, index) => (
                <View key={item} style={styles.setupRow}>
                  <View style={[styles.setupNumber, {backgroundColor: c.primary}]}><Text style={{color: '#FFFFFF', fontWeight: '800'}}>{index + 1}</Text></View>
                  <Text style={[styles.welcomeBenefitText, {color: c.ink}]}>{item}</Text>
                </View>
              ))}
            </View>
          )}
          {step === 'phone' && (
            <>
              <View style={[styles.phoneRow, {borderColor: c.border, backgroundColor: c.bg}]}>
                <Text style={[styles.countryCode, {color: c.ink}]}>+91</Text>
                <TextInput
                  accessibilityLabel="Mobile number"
                  keyboardType="phone-pad"
                  maxLength={10}
                  onChangeText={setPhone}
                  placeholder="98765 43210"
                  placeholderTextColor={c.muted}
                  style={[styles.phoneInput, {color: c.ink}]}
                  value={phone}
                />
              </View>
              <Text style={[styles.terms, {color: c.muted}]}>We'll use your number to sign you in.</Text>
            </>
          )}
          {step === 'otp' && (
            <>
              <Text style={[styles.profileMeta, {color: c.muted, marginTop: 8}]}>Enter the 6-digit code sent to +91 {phone}.</Text>
              <TextInput
                accessibilityLabel="One-time password"
                keyboardType="number-pad"
                maxLength={6}
                onChangeText={setCode}
                placeholder="123456"
                placeholderTextColor={c.muted}
                style={[styles.otpInput, {backgroundColor: c.bg, borderColor: c.border, color: c.ink}]}
                value={code}
              />
              <Text style={[styles.terms, {color: c.muted}]}>Prototype only: use 123456.</Text>
            </>
          )}
          {step === 'name' && (
            <TextInput
              accessibilityLabel="Display name"
              maxLength={30}
              onChangeText={setName}
              placeholder="Your display name"
              placeholderTextColor={c.muted}
              style={[styles.nameInput, {backgroundColor: c.bg, borderColor: c.border, color: c.ink}]}
              value={name}
            />
          )}
          {step === 'avatar' && (
            <View style={styles.avatarChoices}>
              {(['female', 'male'] as const).map(item => (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityState={{selected: avatar === item}}
                  key={item}
                  onPress={() => setAvatar(item)}
                  style={[styles.avatarChoice, {borderColor: avatar === item ? c.primary : c.border, backgroundColor: c.bg}]}>
                  <View style={[styles.avatarLarge, {backgroundColor: item === 'female' ? '#FF9AC2' : '#6C63FF'}]}>
                    <Text style={styles.avatarLargeText}>{item === 'female' ? 'F' : 'M'}</Text>
                  </View>
                  <Text style={{color: c.ink, fontWeight: '700', marginTop: 8}}>{item === 'female' ? 'Female avatar' : 'Male avatar'}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
          {step === 'interests' && (
            <View style={styles.choiceGrid}>
              {interestsList.map(item => (
                <TouchableOpacity key={item} onPress={() => toggle(interests, item, setInterests)}
                  style={[styles.choiceChip, {borderColor: interests.includes(item) ? c.primary : c.border, backgroundColor: interests.includes(item) ? c.primary : c.bg}]}>
                  <Text style={{color: interests.includes(item) ? '#FFFFFF' : c.ink, fontWeight: '700'}}>{item}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
          {step === 'languages' && (
            <View style={styles.choiceGrid}>
              {languagesList.map(item => (
                <TouchableOpacity key={item} onPress={() => toggle(languages, item, setLanguages)}
                  style={[styles.choiceChip, {borderColor: languages.includes(item) ? c.primary : c.border, backgroundColor: languages.includes(item) ? c.primary : c.bg}]}>
                  <Text style={{color: languages.includes(item) ? '#FFFFFF' : c.ink, fontWeight: '700'}}>{item}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
          {!!error && <Text accessibilityRole="alert" style={{color: '#D83B55', marginTop: 12}}>{error}</Text>}
          <TouchableOpacity onPress={advance} style={[styles.primaryButton, {backgroundColor: c.primary}]}>
            <Text style={styles.primaryButtonText}>{step === 'welcome' ? 'Get started' : step === 'languages' ? 'Finish setup' : step === 'phone' ? 'Send OTP' : 'Continue'}</Text>
          </TouchableOpacity>
          {step !== 'welcome' && (
            <TouchableOpacity onPress={() => {setError(''); setStep(['phone', 'otp', 'name', 'avatar', 'interests', 'languages'][stepIndex - 2] as typeof step);}} style={styles.textButton}>
              <Text style={{color: c.muted, fontWeight: '700'}}>Back</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function ConceptSwitch({selected, onChange, c}: {selected: ConceptId; onChange: (id: ConceptId) => void; c: (typeof concepts)[ConceptId]}) {
  return (
    <View style={styles.switcher}>
      {(['A', 'B', 'C'] as ConceptId[]).map(id => (
        <TouchableOpacity
          key={id}
          onPress={() => onChange(id)}
          style={[styles.switchChip, {borderColor: c.border}, selected === id && {backgroundColor: c.primary, borderColor: c.primary}]}>
          <Text style={{color: selected === id ? '#FFFFFF' : c.ink, fontWeight: '800', fontSize: 12}}>Concept {id}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

function HomeView({concept, c, onProfile}: {concept: ConceptId; c: (typeof concepts)[ConceptId]; onProfile: (p: (typeof people)[0]) => void}) {
  const [category, setCategory] = useState('For you');
  const [query, setQuery] = useState('');
  const [onlineOnly, setOnlineOnly] = useState(false);
  const categories = ['For you', 'Relationships', 'Career', 'Music', 'Gaming'];
  const visiblePeople = people.filter(person => {
    const matchesCategory = category === 'For you'
      || person.topic.toLowerCase().includes(category.toLowerCase())
      || (category === 'Relationships' && person.topic === 'Life & advice');
    const matchesQuery = `${person.name} ${person.topic} ${person.lang}`.toLowerCase().includes(query.trim().toLowerCase());
    const matchesAvailability = !onlineOnly || person.status === 'Online';
    return matchesCategory && matchesQuery && matchesAvailability;
  });
  const featuredPerson = visiblePeople[0];

  return (
    <View>
      <View style={[styles.searchBox, {backgroundColor: c.surface, borderColor: c.border}]}>
        <Text style={{color: c.muted, fontSize: 16}}>⌕</Text>
        <TextInput
          accessibilityLabel="Search people by name, interest, or language"
          onChangeText={setQuery}
          placeholder="Search people, interests, languages"
          placeholderTextColor={c.muted}
          style={[styles.searchInput, {color: c.ink}]}
          value={query}
        />
      </View>
      <TouchableOpacity onPress={() => setOnlineOnly(!onlineOnly)} style={[styles.filterButton, {borderColor: onlineOnly ? c.primary : c.border, backgroundColor: onlineOnly ? c.primary : c.surface}]}>
        <Text style={{color: onlineOnly ? '#FFFFFF' : c.ink, fontWeight: '700'}}>{onlineOnly ? '✓ Online now' : 'Filter · online now'}</Text>
      </TouchableOpacity>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryRow}>
        {categories.map(item => (
          <TouchableOpacity key={item} onPress={() => setCategory(item)} style={[styles.categoryChip, {borderColor: c.border}, category === item && {backgroundColor: c.primary, borderColor: c.primary}]}>
            <Text style={{color: category === item ? '#FFFFFF' : c.ink, fontWeight: '700', fontSize: 13}}>{item}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {concept === 'C' ? (
        <View>
          <Text style={[styles.sectionTitle, {color: c.ink}]}>Live now</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.liveRow}>
            {visiblePeople.map(person => (
              <TouchableOpacity key={person.name} onPress={() => onProfile(person)} style={[styles.liveCard, {backgroundColor: c.surface, borderColor: c.border}]}>
                <View style={[styles.avatarLarge, {backgroundColor: person.avatar}]}>
                  <Text style={styles.avatarLargeText}>{person.icon}</Text>
                  <View style={[styles.liveWave, {backgroundColor: c.primary}]}><Text style={styles.liveWaveText}>{person.status === 'Online' ? 'LIVE' : 'OPEN'}</Text></View>
                </View>
                <Text style={[styles.cardName, {color: c.ink}]}>{person.name}</Text>
                <Text style={[styles.cardMeta, {color: c.muted}]}>{person.topic}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      ) : concept === 'B' ? (
        <View>
          {featuredPerson ? (
            <>
              <Text style={[styles.sectionTitle, {color: c.ink}]}>A thoughtful place to start</Text>
              <TouchableOpacity onPress={() => onProfile(featuredPerson)} style={[styles.editorialFeature, {backgroundColor: c.surface, borderColor: c.border}]}>
                <View style={[styles.avatarLarge, {backgroundColor: featuredPerson.avatar}]}>
                  <Text style={styles.avatarLargeText}>{featuredPerson.icon}</Text>
                  <View style={[styles.presenceDot, {backgroundColor: c.online, borderColor: c.surface}]} />
                </View>
                <Text style={[styles.eyebrow, {color: c.primary, marginTop: 16}]}>AVAILABLE NOW · TODAY'S PICK</Text>
                <Text style={[styles.editorialName, {color: c.ink}]}>{featuredPerson.name}, {featuredPerson.age}</Text>
                <Text style={[styles.cardMeta, {color: c.muted}]}>{featuredPerson.topic} · {featuredPerson.lang}</Text>
                <Text style={[styles.profileBio, {color: c.muted, textAlign: 'left'}]}>
                  Thoughtful conversations, at your pace. Explore a profile to see availability and the full per-minute rate before calling.
                </Text>
                <View style={[styles.editorialFooter, {borderTopColor: c.border}]}>
                  <Text style={[styles.rateSmall, {color: c.ink}]}>₹{featuredPerson.rate}<Text style={[styles.perMinute, {color: c.muted}]}> / min</Text></Text>
                  <Text style={{color: c.primary, fontWeight: '800'}}>View profile  ›</Text>
                </View>
              </TouchableOpacity>
              <Text style={[styles.sectionTitle, {color: c.ink, marginTop: 22}]}>More available</Text>
            </>
          ) : <Text style={[styles.profileBio, {color: c.muted}]}>No matches yet. Try another interest or search.</Text>}
          {visiblePeople.slice(1).map(person => (
            <TouchableOpacity key={person.name} onPress={() => onProfile(person)} style={[styles.personCard, styles.personCardMinimal, {backgroundColor: c.surface, borderColor: c.border}]}>
              <View style={[styles.avatar, {backgroundColor: person.avatar}]}><Text style={styles.avatarText}>{person.icon}</Text></View>
              <View style={styles.personInfo}>
                <Text style={[styles.cardName, {color: c.ink}]}>{person.name}, {person.age}</Text>
                <Text style={[styles.cardMeta, {color: c.muted}]}>{person.topic} · {person.lang}</Text>
              </View>
              <Text style={[styles.rateSmall, {color: c.ink}]}>₹{person.rate}</Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : (
        <View>
          <Text style={[styles.sectionTitle, {color: c.ink}]}>Recommended for you</Text>
          {visiblePeople.map(person => (
            <TouchableOpacity key={person.name} onPress={() => onProfile(person)} style={[styles.personCard, {backgroundColor: c.surface, borderColor: c.border}]}>
              <View style={[styles.avatar, {backgroundColor: person.avatar}]}>
                <Text style={styles.avatarText}>{person.icon}</Text>
              </View>
              <View style={styles.personInfo}>
                <Text style={[styles.cardName, {color: c.ink}]}>{person.name}, {person.age}</Text>
                <Text style={[styles.cardMeta, {color: c.muted}]}>{person.topic} • {person.lang}</Text>
                <View style={styles.statusRow}>
                  <View style={[styles.statusDot, {backgroundColor: c.online}]} />
                  <Text style={[styles.statusText, {color: c.muted}]}>{person.status}</Text>
                </View>
              </View>
              <View style={styles.personRate}>
                <Text style={[styles.rateSmall, {color: c.ink}]}>₹{person.rate}</Text>
                <Text style={[styles.perMinute, {color: c.muted}]}>/ min</Text>
              </View>
            </TouchableOpacity>
          ))}
          {visiblePeople.length === 0 && <Text style={[styles.profileBio, {color: c.muted}]}>No matches yet. Try a different search or category.</Text>}
        </View>
      )}
    </View>
  );
}

function ChatsView({c}: {c: (typeof concepts)[ConceptId]}) {
  const [activeChat, setActiveChat] = useState<(typeof people)[number] | null>(null);
  const [draft, setDraft] = useState('');
  const [sentMessages, setSentMessages] = useState<string[]>([]);

  return (
    <>
      <View>
        {people.slice(0, 3).map((person, i) => (
          <TouchableOpacity key={person.name} onPress={() => setActiveChat(person)} style={[styles.chatRow, {borderColor: c.border}]}>
            <View style={[styles.avatar, {backgroundColor: person.avatar}]}><Text style={styles.avatarText}>{person.icon}</Text></View>
            <View style={{flex: 1}}>
              <Text style={[styles.cardName, {color: c.ink}]}>{person.name}</Text>
              <Text style={[styles.cardMeta, {color: c.muted}]}>{i === 0 ? 'See you in a bit!' : i === 1 ? 'That sounds interesting.' : 'Thanks for listening.'}</Text>
            </View>
            <Text style={[styles.chatTime, {color: c.muted}]}>{i === 0 ? 'Now' : `${i + 4}m`}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <Modal visible={!!activeChat} animationType="slide" onRequestClose={() => setActiveChat(null)}>
        <SafeAreaView style={[styles.chatScreen, {backgroundColor: c.bg}]}>
          <View style={[styles.chatHeader, {borderBottomColor: c.border}]}>
            <TouchableOpacity onPress={() => setActiveChat(null)} accessibilityLabel="Back to conversations">
              <Text style={{color: c.primary, fontWeight: '800'}}>‹ Back</Text>
            </TouchableOpacity>
            <Text style={[styles.cardName, {color: c.ink}]}>{activeChat?.name || 'Conversation'}</Text>
            <View style={{width: 46}} />
          </View>
          <ScrollView contentContainerStyle={styles.messageList}>
            <View style={[styles.messageBubble, {backgroundColor: c.surface, alignSelf: 'flex-start'}]}>
              <Text style={{color: c.ink}}>Hi! What would you like to talk about?</Text>
            </View>
            <View style={[styles.messageBubble, {backgroundColor: c.primary, alignSelf: 'flex-end'}]}>
              <Text style={{color: '#FFFFFF'}}>I wanted to chat about {activeChat?.topic.toLowerCase()}.</Text>
            </View>
            {sentMessages.map((message, index) => (
              <View key={`${message}-${index}`} style={[styles.messageBubble, {backgroundColor: c.primary, alignSelf: 'flex-end'}]}>
                <Text style={{color: '#FFFFFF'}}>{message}</Text>
              </View>
            ))}
          </ScrollView>
          <View style={[styles.chatComposer, {backgroundColor: c.surface, borderColor: c.border}]}>
            <TextInput
              accessibilityLabel="Write a message"
              onChangeText={setDraft}
              placeholder="Write a message"
              placeholderTextColor={c.muted}
              style={[styles.composerInput, {color: c.ink}]}
              value={draft}
            />
            <TouchableOpacity
              accessibilityRole="button"
              disabled={!draft.trim()}
              onPress={() => {setSentMessages([...sentMessages, draft.trim()]); setDraft('');}}
              style={[styles.sendButton, {backgroundColor: draft.trim() ? c.primary : c.border}]}>
              <Text style={{color: '#FFFFFF', fontWeight: '800'}}>Send</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>
    </>
  );
}

function WalletView({
  c,
  balance,
  onBalanceChange,
  activity,
  onActivityChange,
  onTopUpComplete,
}: {
  c: (typeof concepts)[ConceptId];
  balance: number;
  onBalanceChange: React.Dispatch<React.SetStateAction<number>>;
  activity: string;
  onActivityChange: (value: string) => void;
  onTopUpComplete: () => void;
}) {
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'Card'>('UPI');
  const [paymentState, setPaymentState] = useState<'select' | 'processing' | 'success' | 'failure'>('select');

  const startPayment = () => {
    setPaymentState('processing');
    setTimeout(() => {
      if (selectedAmount !== null) {
        onBalanceChange(current => current + selectedAmount);
        onActivityChange(`Mock top-up · +₹${selectedAmount}`);
      }
      setPaymentState('success');
    }, 700);
  };

  const closePayment = () => {
    setSelectedAmount(null);
    setPaymentState('select');
  };

  return (
    <>
      <View>
        <View style={[styles.walletHero, {backgroundColor: c.secondary}]}>
          <Text style={styles.walletHeroLabel}>Available balance · mock</Text>
          <Text style={styles.walletHeroAmount}>₹{balance}</Text>
          <Text style={styles.walletHeroMeta}>No real payment is processed in this prototype.</Text>
        </View>
        <Text style={[styles.sectionTitle, {color: c.ink}]}>Add money</Text>
        {[100, 250, 500].map(amount => (
          <TouchableOpacity key={amount} onPress={() => setSelectedAmount(amount)} style={[styles.walletPackage, {borderColor: c.border, backgroundColor: c.surface}]}>
            <Text style={{color: c.ink, fontWeight: '800'}}>₹{amount}</Text>
            <Text style={{color: c.muted}}>Mock amount</Text>
            <Text style={{color: c.primary, fontWeight: '800'}}>Add</Text>
          </TouchableOpacity>
        ))}
        <Text style={[styles.sectionTitle, {color: c.ink, marginTop: 22}]}>Recent activity</Text>
        <View style={[styles.transaction, {borderColor: c.border}]}>
          <Text style={{color: c.ink}}>{activity}</Text>
          <Text style={{color: c.muted}}>Mock</Text>
        </View>
        <View style={[styles.transaction, {borderColor: c.border, marginTop: 8}]}>
          <Text style={{color: c.ink}}>Refund · sample</Text>
          <Text style={{color: c.online}}>+₹20</Text>
        </View>
      </View>
      <Modal visible={selectedAmount !== null} transparent animationType="slide" onRequestClose={closePayment}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.profileSheet, {backgroundColor: c.surface}]}>
            {paymentState === 'select' && (
              <>
                <Text style={[styles.cardTitle, {color: c.ink}]}>Add ₹{selectedAmount}</Text>
                <Text style={[styles.profileMeta, {color: c.muted}]}>Choose a mock payment method.</Text>
                {(['UPI', 'Card'] as const).map(method => (
                  <TouchableOpacity key={method} onPress={() => setPaymentMethod(method)} style={[styles.walletPackage, {borderColor: paymentMethod === method ? c.primary : c.border}]}>
                    <Text style={{color: c.ink, fontWeight: '700'}}>{method}</Text>
                    <Text style={{color: c.primary}}>{paymentMethod === method ? 'Selected' : 'Select'}</Text>
                  </TouchableOpacity>
                ))}
                <TouchableOpacity onPress={startPayment} style={[styles.primaryButton, {backgroundColor: c.primary, width: '100%'}]}>
                  <Text style={styles.primaryButtonText}>Pay with {paymentMethod}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setPaymentState('failure')} style={styles.textButton}>
                  <Text style={{color: c.muted, fontWeight: '700'}}>Simulate payment failure</Text>
                </TouchableOpacity>
              </>
            )}
            {paymentState === 'processing' && <Text style={[styles.cardTitle, {color: c.ink}]}>Processing mock payment…</Text>}
            {paymentState === 'success' && (
              <>
                <Text style={[styles.cardTitle, {color: c.ink}]}>Top-up successful</Text>
                <Text style={[styles.profileMeta, {color: c.muted}]}>Mock balance updated to ₹{balance}.</Text>
                <TouchableOpacity onPress={() => {closePayment(); onTopUpComplete();}} style={[styles.primaryButton, {backgroundColor: c.primary, width: '100%'}]}>
                  <Text style={styles.primaryButtonText}>Done</Text>
                </TouchableOpacity>
              </>
            )}
            {paymentState === 'failure' && (
              <>
                <Text style={[styles.cardTitle, {color: c.ink}]}>Payment not completed</Text>
                <Text style={[styles.profileMeta, {color: c.muted}]}>Your mock balance is unchanged.</Text>
                <TouchableOpacity onPress={() => setPaymentState('select')} style={[styles.primaryButton, {backgroundColor: c.primary, width: '100%'}]}>
                  <Text style={styles.primaryButtonText}>Try again</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={closePayment} style={styles.textButton}>
                  <Text style={{color: c.muted, fontWeight: '700'}}>Cancel</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </>
  );
}

function ExpertView({
  c,
  status,
  online,
  onStatus,
  onOnline,
}: {
  c: (typeof concepts)[ConceptId];
  status: 'None' | 'Pending' | 'Changes requested' | 'Approved' | 'Rejected';
  online: boolean;
  onStatus: (s: 'None' | 'Pending' | 'Changes requested' | 'Approved' | 'Rejected') => void;
  onOnline: (v: boolean) => void;
}) {
  const [applicationStep, setApplicationStep] = useState(-1);
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [rate, setRate] = useState('');
  const [selectedOptions, setSelectedOptions] = useState<string[]>([]);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [formError, setFormError] = useState('');
  const [incomingCall, setIncomingCall] = useState(false);
  const [incomingAccepted, setIncomingAccepted] = useState(false);
  const [expertTool, setExpertTool] = useState<string | null>(null);
  const steps = ['Basic information', 'Avatar', 'Short bio', 'Languages', 'Interests', 'Conversation preferences', 'Rate and availability', 'Terms'];
  const options = applicationStep === 3
    ? ['Hindi', 'English', 'Tamil', 'Telugu']
    : applicationStep === 4
      ? ['Relationships', 'Career', 'Music', 'Gaming', 'Wellness']
      : applicationStep === 5
        ? ['Friendly chat', 'Life experience', 'Career conversations']
        : applicationStep === 6
          ? ['Weekdays', 'Weekends', 'Mornings', 'Evenings']
          : [];
  const toggleOption = (option: string) => {
    setSelectedOptions(current => current.includes(option)
      ? current.filter(item => item !== option)
      : [...current, option]);
  };
  const advanceApplication = () => {
    setFormError('');
    if (applicationStep === 0 && !name.trim()) {
      setFormError('Enter your display name to continue.');
      return;
    }
    if (applicationStep === 2 && !bio.trim()) {
      setFormError('Add a short bio to continue.');
      return;
    }
    if ([3, 4, 5].includes(applicationStep) && !options.some(option => selectedOptions.includes(option))) {
      setFormError('Choose at least one option.');
      return;
    }
    if (applicationStep === 6 && (!rate.trim() || Number(rate) <= 0)) {
      setFormError('Enter a rate greater than zero.');
      return;
    }
    if (applicationStep === 7 && !termsAccepted) {
      setFormError('Accept the expert terms to submit.');
      return;
    }
    if (applicationStep === steps.length - 1) {
      onStatus('Pending');
      return;
    }
    setApplicationStep(current => current + 1);
  };

  return (
    <View>
      {status === 'None' && (
        <View style={[styles.expertCard, {backgroundColor: c.surface, borderColor: c.border}]}>
          {applicationStep === -1 ? (
            <>
              <Text style={[styles.cardTitle, {color: c.ink}]}>Become an expert</Text>
              <Text style={[styles.profileBio, {color: c.muted}]}>Use your existing account. Create a profile and submit it for review before receiving calls.</Text>
              {['Profile and avatar', 'Languages and interests', 'Rate and availability', 'Admin approval'].map((item, index) => (
                <View key={item} style={styles.setupRow}><View style={[styles.setupNumber, {backgroundColor: c.primary}]}><Text style={{color: '#FFFFFF', fontWeight: '800'}}>{index + 1}</Text></View><Text style={{color: c.ink, fontWeight: '700'}}>{item}</Text></View>
              ))}
              <TouchableOpacity onPress={() => setApplicationStep(0)} style={[styles.primaryButton, {backgroundColor: c.primary}]}><Text style={styles.primaryButtonText}>Start application</Text></TouchableOpacity>
            </>
          ) : (
            <>
              <Text style={[styles.eyebrow, {color: c.muted}]}>STEP {applicationStep + 1} OF {steps.length}</Text>
              <Text style={[styles.cardTitle, {color: c.ink, marginTop: 6}]}>{steps[applicationStep]}</Text>
              {applicationStep === 0 && (
                <TextInput accessibilityLabel="Expert display name" onChangeText={setName} placeholder="Display name" placeholderTextColor={c.muted} style={[styles.nameInput, {backgroundColor: c.bg, borderColor: c.border, color: c.ink}]} value={name} />
              )}
              {applicationStep === 1 && (
                <View style={styles.avatarChoices}>
                  {['Avatar 1', 'Avatar 2'].map((item, index) => (
                    <TouchableOpacity key={item} onPress={() => setSelectedOptions([item])} style={[styles.avatarChoice, {borderColor: selectedOptions.includes(item) ? c.primary : c.border, backgroundColor: c.bg}]}>
                      <View style={[styles.avatarLarge, {backgroundColor: index === 0 ? '#FF9AC2' : '#6C63FF'}]}><Text style={styles.avatarLargeText}>{index === 0 ? 'F' : 'M'}</Text></View>
                      <Text style={{color: c.ink, marginTop: 8}}>{index === 0 ? 'Female avatar' : 'Male avatar'}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
              {applicationStep === 2 && (
                <TextInput accessibilityLabel="Expert bio" multiline maxLength={240} onChangeText={setBio} placeholder="A short introduction" placeholderTextColor={c.muted} style={[styles.bioInput, {backgroundColor: c.bg, borderColor: c.border, color: c.ink}]} value={bio} />
              )}
              {[3, 4, 5, 6].includes(applicationStep) && (
                <View style={styles.choiceGrid}>
                  {applicationStep === 6 && (
                    <TextInput accessibilityLabel="Rate per minute" keyboardType="number-pad" onChangeText={setRate} placeholder="₹ per minute" placeholderTextColor={c.muted} style={[styles.nameInput, {backgroundColor: c.bg, borderColor: c.border, color: c.ink, width: '100%'}]} value={rate} />
                  )}
                  {options.map(option => (
                    <TouchableOpacity key={option} onPress={() => toggleOption(option)} style={[styles.choiceChip, {borderColor: selectedOptions.includes(option) ? c.primary : c.border, backgroundColor: selectedOptions.includes(option) ? c.primary : c.bg}]}>
                      <Text style={{color: selectedOptions.includes(option) ? '#FFFFFF' : c.ink, fontWeight: '700'}}>{option}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
              {applicationStep === 7 && (
                <TouchableOpacity onPress={() => setTermsAccepted(!termsAccepted)} style={[styles.termsRow, {borderColor: c.border}]}>
                  <Text style={{color: c.primary, fontSize: 20}}>{termsAccepted ? '☑' : '□'}</Text>
                  <Text style={{color: c.ink, flex: 1}}>I agree to the expert terms and community standards.</Text>
                </TouchableOpacity>
              )}
              {!!formError && <Text accessibilityRole="alert" style={{color: '#D83B55', marginTop: 12}}>{formError}</Text>}
              <View style={styles.stepActions}>
                <TouchableOpacity onPress={() => setApplicationStep(current => Math.max(0, current - 1))} style={[styles.secondaryButton, {borderColor: c.border, flex: 1}]}>
                  <Text style={{color: c.ink, fontWeight: '700'}}>Back</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  disabled={applicationStep === 7 && !termsAccepted}
                  onPress={advanceApplication}
                  style={[styles.primaryButton, {backgroundColor: c.primary, flex: 1, opacity: applicationStep === 7 && !termsAccepted ? 0.5 : 1}]}>
                  <Text style={styles.primaryButtonText}>{applicationStep === 7 ? 'Submit application' : 'Continue'}</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      )}
      {(status === 'Pending' || status === 'Changes requested' || status === 'Rejected') && (
        <View style={[styles.expertCard, {backgroundColor: c.surface, borderColor: c.border}]}>
          <Text style={[styles.cardTitle, {color: c.ink}]}>
            {status === 'Pending' ? 'Application pending' : status === 'Changes requested' ? 'Changes requested' : 'Application not approved'}
          </Text>
          <Text style={[styles.profileBio, {color: c.muted}]}>
            {status === 'Pending' ? 'Your profile is under review. Approval does not automatically make you available for calls.' : 'This is a simulated review state. You can revise and resubmit in the prototype.'}
          </Text>
          {status !== 'Pending' && (
            <TouchableOpacity onPress={() => {onStatus('None'); setApplicationStep(0);}} style={[styles.secondaryButton, {borderColor: c.border}]}>
              <Text style={{color: c.ink, fontWeight: '700'}}>Edit application</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={() => onStatus('Approved')} style={[styles.primaryButton, {backgroundColor: c.primary}]}><Text style={styles.primaryButtonText}>Simulate approval</Text></TouchableOpacity>
          {status === 'Pending' && (
            <View style={styles.stepActions}>
              <TouchableOpacity onPress={() => onStatus('Changes requested')} style={[styles.secondaryButton, {borderColor: c.border, flex: 1}]}>
                <Text style={{color: c.ink, fontWeight: '700'}}>Request changes</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => onStatus('Rejected')} style={[styles.secondaryButton, {borderColor: c.border, flex: 1}]}>
                <Text style={{color: c.ink, fontWeight: '700'}}>Simulate reject</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}
      {status === 'Approved' && (
        <View>
          <View style={[styles.walletHero, {backgroundColor: c.secondary}]}>
            <Text style={styles.walletHeroLabel}>Expert earnings</Text>
            <Text style={styles.walletHeroAmount}>₹1,840</Text>
            <Text style={styles.walletHeroMeta}>₹640 available for payout</Text>
          </View>
          <View style={[styles.toggleRow, {borderColor: c.border}]}>
            <View><Text style={[styles.cardName, {color: c.ink}]}>Accept calls</Text><Text style={{color: c.muted, fontSize: 12}}>{online ? 'You are live' : 'You are offline'}</Text></View>
            <TouchableOpacity onPress={() => onOnline(!online)} style={[styles.toggle, {backgroundColor: online ? c.online : c.border}]}><View style={[styles.toggleKnob, online && {transform: [{translateX: 20}]}]} /></TouchableOpacity>
          </View>
          {online && (
            <TouchableOpacity onPress={() => {setIncomingAccepted(false); setIncomingCall(true);}} style={[styles.primaryButton, {backgroundColor: c.primary}]}>
              <Text style={styles.primaryButtonText}>Simulate incoming call</Text>
            </TouchableOpacity>
          )}
          <Text style={[styles.sectionTitle, {color: c.ink, marginTop: 22}]}>Your expert tools</Text>
          {['Availability schedule', 'Incoming calls', 'Call history', 'Earnings and payouts', 'Edit expert profile'].map(item => (
            <TouchableOpacity key={item} onPress={() => setExpertTool(item)} style={[styles.settingRow, {borderColor: c.border}]}><Text style={{color: c.ink, fontWeight: '600'}}>{item}</Text><Text style={{color: c.muted}}>›</Text></TouchableOpacity>
          ))}
        </View>
      )}
      <Modal visible={incomingCall} animationType="fade" onRequestClose={() => setIncomingCall(false)}>
        <SafeAreaView style={[styles.incomingScreen, {backgroundColor: incomingAccepted ? c.secondary : c.bg}]}>
          <Text style={[styles.callStatus, {color: incomingAccepted ? '#FFFFFF' : c.muted}]}>
            {incomingAccepted ? 'CONNECTED · MOCK CALL' : 'INCOMING VOICE CALL'}
          </Text>
          <View style={[styles.callAvatar, {backgroundColor: incomingAccepted ? '#FFFFFF22' : '#6C63FF', borderColor: incomingAccepted ? '#FFFFFF55' : c.border}]}>
            <Text style={styles.callAvatarText}>R</Text>
          </View>
          <Text style={[styles.profileName, {color: incomingAccepted ? '#FFFFFF' : c.ink}]}>Rohan</Text>
          <Text style={[styles.profileMeta, {color: incomingAccepted ? '#FFFFFFCC' : c.muted}]}>Mock caller · rate shown before connection</Text>
          {incomingAccepted ? (
            <View style={styles.callControls}>
              <TouchableOpacity onPress={() => setIncomingCall(false)} style={styles.callControl}>
                <View style={styles.endCall}><Text style={styles.endCallText}>End</Text></View>
                <Text style={styles.callControlText}>End call</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.incomingActions}>
              <TouchableOpacity onPress={() => setIncomingCall(false)} style={[styles.secondaryButton, {borderColor: c.border, flex: 1}]}>
                <Text style={{color: c.ink, fontWeight: '800'}}>Reject</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setIncomingAccepted(true)} style={[styles.primaryButton, {backgroundColor: c.online, flex: 1}]}>
                <Text style={styles.primaryButtonText}>Accept</Text>
              </TouchableOpacity>
            </View>
          )}
        </SafeAreaView>
      </Modal>
      <Modal visible={!!expertTool} transparent animationType="slide" onRequestClose={() => setExpertTool(null)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.profileSheet, {backgroundColor: c.surface}]}>
            <Text style={[styles.cardTitle, {color: c.ink}]}>{expertTool}</Text>
            {expertTool === 'Availability schedule' && <Text style={[styles.profileMeta, {color: c.muted}]}>Set the hours when you can accept calls. Your online toggle is always under your control.</Text>}
            {expertTool === 'Incoming calls' && <Text style={[styles.profileMeta, {color: c.muted}]}>{online ? 'You are online. Use “Simulate incoming call” to review an incoming call.' : 'You are offline and will not receive calls.'}</Text>}
            {expertTool === 'Call history' && <Text style={[styles.profileMeta, {color: c.muted}]}>Mock call · connected duration shown in history after a call ends.</Text>}
            {expertTool === 'Earnings and payouts' && <Text style={[styles.profileMeta, {color: c.muted}]}>Mock earnings summary. Payout eligibility and processing rules are not configured in this prototype.</Text>}
            {expertTool === 'Edit expert profile' && <Text style={[styles.profileMeta, {color: c.muted}]}>Edit your approved bio, languages, interests, and rate. No profile photo upload is available.</Text>}
            <TouchableOpacity onPress={() => setExpertTool(null)} style={[styles.primaryButton, {backgroundColor: c.primary, width: '100%'}]}>
              <Text style={styles.primaryButtonText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function ProfileView({c, onLogout}: {c: (typeof concepts)[ConceptId]; onLogout: () => void}) {
  const [selectedSetting, setSelectedSetting] = useState<string | null>(null);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [onlineVisible, setOnlineVisible] = useState(true);
  const [blockedPeople, setBlockedPeople] = useState(['Kabir']);
  const [feedback, setFeedback] = useState('');
  const settings = ['Edit profile', 'Preferences', 'Notifications', 'Privacy', 'Blocked users', 'Help & support', 'Terms and conditions', 'Privacy policy', 'Delete account'];

  const closeSetting = () => {
    setSelectedSetting(null);
    setFeedback('');
  };

  return (
    <>
      <View>
        <View style={[styles.profileHeader, {borderColor: c.border}]}>
          <View style={[styles.avatarLarge, {backgroundColor: '#6C63FF'}]}><Text style={styles.avatarLargeText}>R</Text></View>
          <View><Text style={[styles.profileName, {color: c.ink}]}>Riya Sharma</Text><Text style={[styles.profileMeta, {color: c.muted}]}>+91 98765 43210</Text></View>
        </View>
        {settings.map(item => (
          <TouchableOpacity key={item} onPress={() => setSelectedSetting(item)} style={[styles.settingRow, {borderColor: c.border}]}>
            <Text style={{color: c.ink, fontWeight: '600'}}>{item}</Text><Text style={{color: c.muted}}>›</Text>
          </TouchableOpacity>
        ))}
        <TouchableOpacity onPress={() => setSelectedSetting('Log out')} style={[styles.logoutButton, {borderColor: c.primary}]}>
          <Text style={{color: c.primary, fontWeight: '800'}}>Log out</Text>
        </TouchableOpacity>
      </View>
      <Modal visible={!!selectedSetting} animationType="slide" onRequestClose={closeSetting}>
        <SafeAreaView style={[styles.chatScreen, {backgroundColor: c.bg}]}>
          <View style={[styles.chatHeader, {borderBottomColor: c.border}]}>
            <TouchableOpacity onPress={closeSetting}><Text style={{color: c.primary, fontWeight: '800'}}>‹ Back</Text></TouchableOpacity>
            <Text style={[styles.cardName, {color: c.ink}]}>{selectedSetting}</Text>
            <View style={{width: 46}} />
          </View>
          <ScrollView contentContainerStyle={styles.settingContent}>
            {selectedSetting === 'Edit profile' && (
              <>
                <Text style={[styles.sectionTitle, {color: c.ink}]}>Your profile</Text>
                <TextInput accessibilityLabel="Edit display name" defaultValue="Riya Sharma" style={[styles.nameInput, {backgroundColor: c.surface, borderColor: c.border, color: c.ink}]} />
                <Text style={[styles.profileMeta, {color: c.muted, marginTop: 12}]}>Predefined avatar · profile photos are not uploaded.</Text>
              </>
            )}
            {selectedSetting === 'Preferences' && (
              <>
                <Text style={[styles.sectionTitle, {color: c.ink}]}>Discovery preferences</Text>
                <Text style={[styles.profileMeta, {color: c.muted}]}>Choose interests and languages to shape recommendations.</Text>
                <View style={styles.choiceGrid}>{['Relationships', 'Career', 'Hindi', 'English', 'Music'].map(item => <View key={item} style={[styles.choiceChip, {borderColor: c.border, backgroundColor: c.surface}]}><Text style={{color: c.ink}}>{item}</Text></View>)}</View>
              </>
            )}
            {selectedSetting === 'Notifications' && (
              <TouchableOpacity onPress={() => setNotificationsEnabled(!notificationsEnabled)} style={[styles.toggleRow, {borderColor: c.border}]}>
                <Text style={{color: c.ink, fontWeight: '700'}}>Call and message notifications</Text>
                <Text style={{color: c.primary}}>{notificationsEnabled ? 'On' : 'Off'}</Text>
              </TouchableOpacity>
            )}
            {selectedSetting === 'Privacy' && (
              <>
                <TouchableOpacity onPress={() => setOnlineVisible(!onlineVisible)} style={[styles.toggleRow, {borderColor: c.border}]}>
                  <Text style={{color: c.ink, fontWeight: '700'}}>Show online status</Text>
                  <Text style={{color: c.primary}}>{onlineVisible ? 'On' : 'Off'}</Text>
                </TouchableOpacity>
                <Text style={[styles.profileMeta, {color: c.muted, marginTop: 14}]}>Calls are private. Audio is not recorded by default.</Text>
              </>
            )}
            {selectedSetting === 'Blocked users' && (
              blockedPeople.length ? blockedPeople.map(person => (
                <View key={person} style={[styles.settingRow, {borderColor: c.border}]}>
                  <Text style={{color: c.ink}}>{person}</Text>
                  <TouchableOpacity onPress={() => setBlockedPeople(blockedPeople.filter(item => item !== person))}><Text style={{color: c.primary, fontWeight: '700'}}>Unblock</Text></TouchableOpacity>
                </View>
              )) : <Text style={[styles.profileMeta, {color: c.muted}]}>You have no blocked users.</Text>
            )}
            {selectedSetting === 'Help & support' && <Text style={[styles.profileMeta, {color: c.muted}]}>Support options and contact details will be provided before production release.</Text>}
            {(selectedSetting === 'Terms and conditions' || selectedSetting === 'Privacy policy') && (
              <Text style={[styles.profileMeta, {color: c.muted}]}>Approved legal copy will appear here. This prototype does not present placeholder text as a legal policy.</Text>
            )}
            {selectedSetting === 'Delete account' && (
              <>
                <Text style={[styles.sectionTitle, {color: c.ink}]}>Delete your account?</Text>
                <Text style={[styles.profileMeta, {color: c.muted}]}>This action is irreversible in production. No account data is changed in this prototype.</Text>
                <TouchableOpacity onPress={() => setFeedback('Prototype only — your account has not been deleted.')} style={[styles.primaryButton, {backgroundColor: '#D83B55'}]}>
                  <Text style={styles.primaryButtonText}>Continue to deletion</Text>
                </TouchableOpacity>
              </>
            )}
            {selectedSetting === 'Log out' && (
              <>
                <Text style={[styles.sectionTitle, {color: c.ink}]}>Log out of LetsConnect?</Text>
                <Text style={[styles.profileMeta, {color: c.muted}]}>You can sign in again using your mobile number.</Text>
                <TouchableOpacity onPress={() => {closeSetting(); onLogout();}} style={[styles.primaryButton, {backgroundColor: c.primary}]}>
                  <Text style={styles.primaryButtonText}>Log out</Text>
                </TouchableOpacity>
              </>
            )}
            {!!feedback && <Text accessibilityRole="alert" style={{color: c.primary, marginTop: 12}}>{feedback}</Text>}
            {selectedSetting !== 'Log out' && (
              <TouchableOpacity onPress={closeSetting} style={[styles.secondaryButton, {borderColor: c.border}]}>
                <Text style={{color: c.ink, fontWeight: '700'}}>Done</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  auth: {flex: 1},
  authContent: {paddingBottom: 32},
  welcomeBenefits: {marginTop: 16},
  welcomeBenefitText: {flex: 1, lineHeight: 20},
  otpInput: {height: 56, borderWidth: 1, borderRadius: 16, marginTop: 16, paddingHorizontal: 16, fontSize: 22, letterSpacing: 8},
  nameInput: {height: 54, borderWidth: 1, borderRadius: 16, marginTop: 18, paddingHorizontal: 14, fontSize: 16},
  bioInput: {minHeight: 112, borderWidth: 1, borderRadius: 16, marginTop: 18, padding: 14, fontSize: 15, textAlignVertical: 'top'},
  avatarChoices: {flexDirection: 'row', justifyContent: 'center', gap: 12, marginTop: 20},
  avatarChoice: {alignItems: 'center', borderWidth: 1, borderRadius: 18, padding: 14, minWidth: 130},
  choiceGrid: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 18},
  choiceChip: {minHeight: 42, borderRadius: 999, borderWidth: 1, paddingHorizontal: 14, justifyContent: 'center'},
  switcher: {flexDirection: 'row', justifyContent: 'center', gap: 8, paddingTop: 12},
  switchChip: {borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8},
  authHero: {alignItems: 'center', marginTop: 80},
  brandMark: {width: 72, height: 72, borderRadius: 24, alignItems: 'center', justifyContent: 'center'},
  brandMarkText: {color: '#FFFFFF', fontSize: 22, fontWeight: '900'},
  brandName: {fontSize: 30, fontWeight: '900', marginTop: 14},
  brandTag: {fontSize: 14, marginTop: 6},
  authCard: {marginHorizontal: 20, marginTop: 52, borderRadius: 24, borderWidth: 1, padding: 20},
  cardTitle: {fontSize: 20, fontWeight: '800'},
  phoneRow: {height: 56, borderWidth: 1, borderRadius: 16, flexDirection: 'row', alignItems: 'center', marginTop: 16},
  countryCode: {paddingHorizontal: 14, fontWeight: '800'},
  phoneInput: {flex: 1, height: '100%', fontSize: 16},
  primaryButton: {height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginTop: 14},
  primaryButtonText: {color: '#FFFFFF', fontSize: 16, fontWeight: '800'},
  terms: {fontSize: 12, textAlign: 'center', marginTop: 14},
  app: {flex: 1},
  topbar: {height: 82, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  eyebrow: {fontSize: 10, fontWeight: '800', letterSpacing: 1.2},
  screenTitle: {fontSize: 20, fontWeight: '900', marginTop: 3, maxWidth: 260},
  wallet: {borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 9},
  scrollContent: {paddingHorizontal: 20, paddingBottom: 30},
  categoryRow: {gap: 8, paddingBottom: 18},
  searchBox: {minHeight: 48, borderWidth: 1, borderRadius: 14, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, marginBottom: 8},
  searchInput: {flex: 1, minHeight: 44, fontSize: 14},
  filterButton: {alignSelf: 'flex-start', minHeight: 38, borderRadius: 999, borderWidth: 1, justifyContent: 'center', paddingHorizontal: 12, marginBottom: 14},
  categoryChip: {borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, height: 38, justifyContent: 'center'},
  sectionTitle: {fontSize: 17, fontWeight: '900', marginBottom: 12},
  liveRow: {gap: 12},
  liveCard: {width: 150, borderRadius: 22, borderWidth: 1, alignItems: 'center', padding: 14},
  editorialFeature: {borderWidth: 1, borderRadius: 8, padding: 20},
  editorialName: {fontSize: 28, fontWeight: '500', marginTop: 6},
  editorialFooter: {borderTopWidth: 1, marginTop: 16, paddingTop: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  personCard: {borderWidth: 1, borderRadius: 20, padding: 12, flexDirection: 'row', alignItems: 'center', marginBottom: 10},
  personCardMinimal: {borderRadius: 8, paddingVertical: 16},
  avatar: {width: 58, height: 58, borderRadius: 20, alignItems: 'center', justifyContent: 'center'},
  avatarText: {color: '#FFFFFF', fontSize: 22, fontWeight: '900'},
  personInfo: {flex: 1, marginLeft: 12},
  cardName: {fontSize: 16, fontWeight: '900'},
  cardMeta: {fontSize: 12, marginTop: 3},
  statusRow: {flexDirection: 'row', alignItems: 'center', marginTop: 6},
  statusDot: {width: 7, height: 7, borderRadius: 4, marginRight: 5},
  statusText: {fontSize: 11, fontWeight: '700'},
  personRate: {alignItems: 'flex-end'},
  rateSmall: {fontSize: 16, fontWeight: '900'},
  perMinute: {fontSize: 10},
  avatarLarge: {width: 84, height: 84, borderRadius: 28, alignItems: 'center', justifyContent: 'center'},
  avatarLargeText: {color: '#FFFFFF', fontSize: 34, fontWeight: '900'},
  presenceDot: {position: 'absolute', right: -2, bottom: 4, width: 18, height: 18, borderRadius: 9, borderWidth: 3},
  liveWave: {position: 'absolute', bottom: 6, borderRadius: 999, paddingHorizontal: 7, paddingVertical: 3},
  liveWaveText: {color: '#FFFFFF', fontSize: 8, fontWeight: '900'},
  tabBar: {height: 74, borderTopWidth: 1, flexDirection: 'row', paddingBottom: 6},
  tabItem: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  tabIcon: {width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center'},
  tabIconText: {fontSize: 12, fontWeight: '900'},
  tabLabel: {fontSize: 9, marginTop: 3, fontWeight: '700'},
  modalBackdrop: {flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end'},
  profileSheet: {width: '100%', borderTopLeftRadius: 28, borderTopRightRadius: 28, alignItems: 'center', padding: 24, paddingBottom: 34},
  profileName: {fontSize: 22, fontWeight: '900', marginTop: 12},
  profileMeta: {fontSize: 13, marginTop: 4},
  profileBio: {fontSize: 13, lineHeight: 20, textAlign: 'center', marginTop: 14},
  rateBox: {width: '100%', borderRadius: 16, padding: 14, marginTop: 14, alignItems: 'center'},
  rateLabel: {fontSize: 12},
  rateValue: {fontSize: 24, fontWeight: '900', marginTop: 2},
  textButton: {paddingVertical: 14},
  callScreen: {flex: 1, alignItems: 'center', paddingTop: 70},
  callStatus: {fontSize: 11, fontWeight: '900', letterSpacing: 2},
  callAvatar: {width: 150, height: 150, borderRadius: 75, borderWidth: 2, alignItems: 'center', justifyContent: 'center', marginTop: 70},
  callAvatarText: {color: '#FFFFFF', fontSize: 58, fontWeight: '900'},
  callName: {color: '#FFFFFF', fontSize: 28, fontWeight: '900', marginTop: 22},
  callTimer: {color: '#FFFFFFCC', fontSize: 16, marginTop: 8},
  callControls: {flexDirection: 'row', gap: 34, marginTop: 70},
  callControl: {alignItems: 'center'},
  callControlButton: {width: 54, height: 54, borderRadius: 27, backgroundColor: '#FFFFFF22', alignItems: 'center', justifyContent: 'center'},
  callControlText: {color: '#FFFFFF', fontSize: 11, marginTop: 7},
  endCall: {width: 72, height: 72, borderRadius: 36, backgroundColor: '#EF476F', alignItems: 'center', justifyContent: 'center', marginTop: 50},
  endCallText: {color: '#FFFFFF', fontSize: 12, fontWeight: '800'},
  walletAmount: {fontSize: 38, fontWeight: '900', marginTop: 8},
  walletPackage: {height: 58, width: '100%', borderWidth: 1, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, marginTop: 8},
  chatRow: {height: 78, borderBottomWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 12},
  chatScreen: {flex: 1},
  chatHeader: {height: 58, borderBottomWidth: 1, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  messageList: {padding: 16, gap: 10, flexGrow: 1, justifyContent: 'flex-end'},
  messageBubble: {maxWidth: '82%', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10},
  chatComposer: {minHeight: 60, borderTopWidth: 1, padding: 8, flexDirection: 'row', alignItems: 'center', gap: 8},
  composerInput: {flex: 1, minHeight: 44, paddingHorizontal: 12},
  sendButton: {minHeight: 44, borderRadius: 12, paddingHorizontal: 16, justifyContent: 'center'},
  secondaryButton: {height: 48, borderWidth: 1, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginTop: 10},
  termsRow: {minHeight: 58, borderWidth: 1, borderRadius: 14, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, marginTop: 16},
  stepActions: {flexDirection: 'row', gap: 10, marginTop: 8},
  incomingScreen: {flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24},
  incomingActions: {flexDirection: 'row', gap: 12, width: '100%', marginTop: 48},
  chatTime: {fontSize: 11},
  walletHero: {borderRadius: 22, padding: 22, marginBottom: 18},
  walletHeroLabel: {color: '#FFFFFFCC', fontSize: 12},
  walletHeroAmount: {color: '#FFFFFF', fontSize: 36, fontWeight: '900', marginTop: 4},
  walletHeroMeta: {color: '#FFFFFFCC', fontSize: 12, marginTop: 5},
  transaction: {height: 52, borderWidth: 1, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14},
  expertCard: {borderWidth: 1, borderRadius: 22, padding: 18},
  setupRow: {height: 48, flexDirection: 'row', alignItems: 'center', gap: 12},
  setupNumber: {width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center'},
  toggleRow: {height: 76, borderWidth: 1, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, marginTop: 12},
  toggle: {width: 48, height: 28, borderRadius: 14, justifyContent: 'center', padding: 4},
  toggleKnob: {width: 20, height: 20, borderRadius: 10, backgroundColor: '#FFFFFF'},
  profileHeader: {height: 110, borderBottomWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 14},
  settingRow: {height: 54, borderBottomWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  settingContent: {padding: 20},
  logoutButton: {height: 48, borderWidth: 1, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 18},
});
