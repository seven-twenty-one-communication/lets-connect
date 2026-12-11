'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Phone,
  PhoneOff,
  Mic,
  MicOff,
  Volume2,
  ShieldAlert,
  Star,
  Coins,
  Check,
  ArrowLeft,
  Sparkles,
  ExternalLink,
} from 'lucide-react';

type MobileScreenId =
  | 'AUTH'
  | 'SETUP'
  | 'DISCOVER'
  | 'CONFIRM_CALL'
  | 'CALL_ACTIVE'
  | 'INCOMING_CALL'
  | 'HOST_WIZARD'
  | 'WALLET'
  | 'HISTORY'
  | 'PROFILE';

const TOPICS = ['All Topics', 'Casual Chit-Chat', 'Late Night Talks', 'Music & Movies', 'Gaming'];
const LANGS = ['All', 'Hindi', 'English', 'Tamil', 'Telugu'];

const MOCK_LISTENERS = [
  {
    id: '1',
    name: 'Ananya',
    initial: 'A',
    rating: '4.9',
    langs: 'Hindi • English',
    bio: 'Love late night chats, music, and lighthearted banter.',
    rate: 10,
    online: true,
    busy: false,
  },
  {
    id: '2',
    name: 'Rohan',
    initial: 'R',
    rating: '4.8',
    langs: 'Hindi • Punjabi',
    bio: 'Gaming, movies, and everyday life stories. Always ready to listen.',
    rate: 15,
    online: true,
    busy: false,
  },
  {
    id: '3',
    name: 'Meera',
    initial: 'M',
    rating: '4.7',
    langs: 'Tamil • English',
    bio: 'Books, coffee, and calm evening conversations.',
    rate: 10,
    online: true,
    busy: true,
  },
];

export default function MobilePreviewPage() {
  const [screen, setScreen] = useState<MobileScreenId>('DISCOVER');
  const [selectedTopic, setSelectedTopic] = useState('All Topics');
  const [selectedLang, setSelectedLang] = useState('All');
  const [otpStep, setOtpStep] = useState(false);
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(true);
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);
  const [wizardRate, setWizardRate] = useState(10);
  const [hostStatus, setHostStatus] = useState<'APPLY' | 'PENDING' | 'VERIFIED'>('APPLY');
  const [selectedTopics, setSelectedTopics] = useState<string[]>(['Casual Chit-Chat', 'Late Night Talks']);
  const [agreed, setAgreed] = useState(true);

  const toggleWizardTopic = (topic: string) => {
    setSelectedTopics(prev =>
      prev.includes(topic) ? prev.filter(t => t !== topic) : [...prev, topic],
    );
  };

  return (
    <div className="min-h-screen bg-[#070B14] text-[#F8FAFC] flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-[#334155]/60 bg-[#0B0F19] px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#7C3AED] to-[#EC4899] flex items-center justify-center font-extrabold text-white">
            C
          </div>
          <div>
            <h1 className="font-extrabold text-base text-white">Connecto Mobile UI Preview</h1>
            <p className="text-xs text-[#94A3B8]">
              Interactive mock phone frame — click any screen or button to review before finalizing
            </p>
          </div>
        </div>

        <Link
          href="/expert"
          className="px-4 py-2 rounded-full bg-[#151D2F] border border-[#334155] hover:border-[#7C3AED] text-xs font-semibold text-white flex items-center gap-1.5 transition"
        >
          <span>View Web /expert UI</span>
          <ExternalLink className="w-3.5 h-3.5 text-[#A78BFA]" />
        </Link>
      </header>

      <div className="flex-1 max-w-6xl w-full mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Screen Selector */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-[#151D2F] border border-[#334155] rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider">
              Select Mobile Screen
            </h2>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'AUTH', label: '1. Phone OTP Login' },
                  { id: 'SETUP', label: '2. Quick Profile Setup' },
                  { id: 'DISCOVER', label: '3. Discover Listeners' },
                  { id: 'CONFIRM_CALL', label: '4. Call Price Confirm' },
                  { id: 'CALL_ACTIVE', label: '5. Active Audio Call' },
                  { id: 'INCOMING_CALL', label: '6. Incoming Call Alert' },
                  { id: 'HOST_WIZARD', label: '7. Host / Expert Wizard' },
                  { id: 'WALLET', label: '8. Caller Wallet' },
                  { id: 'HISTORY', label: '9. Call History' },
                  { id: 'PROFILE', label: '10. Profile & Safety' },
                ] as Array<{ id: MobileScreenId; label: string }>
              ).map(item => (
                <button
                  key={item.id}
                  onClick={() => setScreen(item.id)}
                  className={`px-3 py-2.5 rounded-xl text-left text-xs font-semibold border transition ${
                    screen === item.id
                      ? 'bg-[#7C3AED] border-[#7C3AED] text-white'
                      : 'bg-[#0B0F19] border-[#334155] text-[#94A3B8] hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-[#151D2F]/60 border border-[#334155]/70 rounded-2xl p-5 space-y-2 text-xs text-[#94A3B8]">
            <div className="font-bold text-white text-sm">Design Tokens Used</div>
            <div className="flex flex-wrap gap-2 pt-1">
              <span className="px-2.5 py-1 rounded-full bg-[#0B0F19] border border-[#334155]">Bg #0B0F19</span>
              <span className="px-2.5 py-1 rounded-full bg-[#151D2F] border border-[#334155]">Card #151D2F</span>
              <span className="px-2.5 py-1 rounded-full bg-[#7C3AED] text-white">Primary #7C3AED</span>
              <span className="px-2.5 py-1 rounded-full bg-[#EC4899] text-white">Accent #EC4899</span>
              <span className="px-2.5 py-1 rounded-full bg-[#F59E0B] text-black font-bold">Coins #F59E0B</span>
            </div>
          </div>
        </div>

        {/* Right: Phone Frame */}
        <div className="lg:col-span-7 flex justify-center">
          <div className="w-[360px] h-[720px] bg-[#0B0F19] rounded-[44px] border-[8px] border-[#1E293B] shadow-2xl overflow-hidden flex flex-col relative">
            {/* Status Bar */}
            <div className="px-6 pt-3 pb-2 flex justify-between items-center text-[11px] font-semibold text-[#94A3B8]">
              <span>6:25</span>
              <div className="w-20 h-4 bg-black rounded-full" />
              <span>5G 94%</span>
            </div>

            {/* Screen Body */}
            <div className="flex-1 overflow-y-auto px-4 pb-4">
              {screen === 'AUTH' && (
                <div className="h-full flex flex-col justify-center py-8 space-y-6">
                  <div className="text-center space-y-2">
                    <div className="w-14 h-14 rounded-2xl bg-[#7C3AED] flex items-center justify-center text-2xl font-extrabold mx-auto">
                      C
                    </div>
                    <div className="text-2xl font-extrabold">Connecto</div>
                    <div className="text-xs text-[#94A3B8]">
                      Real voices. Real friendships. 100% audio & private.
                    </div>
                  </div>
                  <div className="bg-[#151D2F] border border-[#334155] rounded-2xl p-5 space-y-4">
                    <div className="font-bold text-base">
                      {otpStep ? 'Enter 6-Digit OTP' : 'Sign in with Mobile'}
                    </div>
                    {!otpStep ? (
                      <>
                        <div className="flex gap-2">
                          <div className="bg-[#1E293B] px-3 py-3 rounded-xl text-sm font-bold border border-[#334155]">
                            +91
                          </div>
                          <input
                            defaultValue="9876543210"
                            className="flex-1 bg-[#1E293B] px-3 py-3 rounded-xl text-sm text-white border border-[#334155]"
                          />
                        </div>
                        <button
                          onClick={() => setOtpStep(true)}
                          className="w-full py-3 rounded-xl bg-[#7C3AED] font-bold text-sm"
                        >
                          Send OTP
                        </button>
                      </>
                    ) : (
                      <>
                        <input
                          defaultValue="123456"
                          className="w-full bg-[#1E293B] py-3 rounded-xl text-center text-lg font-bold tracking-[0.4em] border border-[#334155]"
                        />
                        <div className="text-[11px] text-[#A78BFA] text-center">
                          Dev OTP Mode: 123456
                        </div>
                        <button
                          onClick={() => {
                            setOtpStep(false);
                            setScreen('SETUP');
                          }}
                          className="w-full py-3 rounded-xl bg-[#7C3AED] font-bold text-sm"
                        >
                          Verify & Continue
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}

              {screen === 'SETUP' && (
                <div className="py-6 space-y-5">
                  <div>
                    <div className="text-xl font-extrabold">Set up your identity</div>
                    <div className="text-xs text-[#94A3B8] mt-1">
                      Pick a nickname and languages. Your phone stays hidden.
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="text-xs font-bold">Display Nickname</div>
                    <input
                      defaultValue="Aarav"
                      className="w-full bg-[#151D2F] border border-[#334155] rounded-xl px-4 py-3 text-sm"
                    />
                  </div>
                  <div className="space-y-2">
                    <div className="text-xs font-bold">Languages You Speak</div>
                    <div className="flex flex-wrap gap-2">
                      {['Hindi', 'English', 'Tamil', 'Telugu', 'Bengali', 'Punjabi'].map((l, i) => (
                        <span
                          key={l}
                          className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
                            i < 2
                              ? 'bg-[#7C3AED] border-[#7C3AED] text-white'
                              : 'bg-[#151D2F] border-[#334155] text-[#94A3B8]'
                          }`}
                        >
                          {l}
                        </span>
                      ))}
                    </div>
                  </div>
                  <button
                    onClick={() => setScreen('DISCOVER')}
                    className="w-full py-3.5 rounded-xl bg-[#7C3AED] font-bold text-sm"
                  >
                    Start Exploring
                  </button>
                </div>
              )}

              {screen === 'DISCOVER' && (
                <div className="space-y-3 pt-1">
                  <div className="flex justify-between items-center">
                    <div>
                      <div className="text-xl font-extrabold">Discover</div>
                      <div className="text-[11px] text-[#94A3B8]">Tap a verified listener to talk now</div>
                    </div>
                    <button
                      onClick={() => setScreen('WALLET')}
                      className="px-3 py-1.5 rounded-full bg-[#151D2F] border border-[#F59E0B] text-[#F59E0B] text-xs font-extrabold"
                    >
                      🪙 120 +
                    </button>
                  </div>

                  {/* Topic Chips */}
                  <div className="flex gap-1.5 overflow-x-auto pb-1">
                    {TOPICS.map(t => (
                      <button
                        key={t}
                        onClick={() => setSelectedTopic(t)}
                        className={`px-3 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap border ${
                          selectedTopic === t
                            ? 'bg-[#7C3AED] border-[#7C3AED] text-white'
                            : 'bg-[#151D2F] border-[#334155] text-[#94A3B8]'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>

                  {/* Language Pills */}
                  <div className="flex gap-1.5 overflow-x-auto pb-1">
                    {LANGS.map(l => (
                      <button
                        key={l}
                        onClick={() => setSelectedLang(l)}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-semibold whitespace-nowrap ${
                          selectedLang === l
                            ? 'bg-[#EC4899]/20 border border-[#EC4899] text-[#EC4899]'
                            : 'bg-[#1E293B] text-[#64748B]'
                        }`}
                      >
                        {l}
                      </button>
                    ))}
                  </div>

                  {/* Listener Cards */}
                  <div className="space-y-3">
                    {MOCK_LISTENERS.map(host => (
                      <div
                        key={host.id}
                        className="bg-[#151D2F] border border-[#334155] rounded-2xl p-3.5 space-y-3"
                      >
                        <div className="flex gap-3">
                          <div className="relative shrink-0">
                            <div className="w-12 h-12 rounded-full bg-[#7C3AED] flex items-center justify-center font-bold text-lg">
                              {host.initial}
                            </div>
                            <span
                              className={`w-3.5 h-3.5 rounded-full border-2 border-[#151D2F] absolute bottom-0 right-0 ${
                                host.busy ? 'bg-[#EF4444]' : 'bg-[#10B981]'
                              }`}
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex justify-between items-center">
                              <span className="font-bold text-sm">{host.name}</span>
                              <span className="text-[11px] text-[#F59E0B] font-bold">★ {host.rating}</span>
                            </div>
                            <div className="text-[11px] text-[#A78BFA] font-semibold">{host.langs}</div>
                            <div className="text-[11px] text-[#94A3B8] line-clamp-2 mt-1">{host.bio}</div>
                          </div>
                        </div>

                        <div className="flex justify-between items-center pt-2 border-t border-[#1E293B]">
                          <span className="px-2.5 py-1 rounded-lg bg-[#F59E0B]/15 text-[#F59E0B] text-xs font-bold">
                            🪙 {host.rate}/min
                          </span>
                          <button
                            disabled={host.busy}
                            onClick={() => setScreen('CONFIRM_CALL')}
                            className={`px-4 py-1.5 rounded-xl text-xs font-bold ${
                              host.busy
                                ? 'bg-[#1E293B] text-[#64748B]'
                                : 'bg-[#7C3AED] text-white'
                            }`}
                          >
                            {host.busy ? 'Busy' : 'Call Now'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {screen === 'CONFIRM_CALL' && (
                <div className="h-full flex flex-col justify-end">
                  <div className="bg-[#151D2F] border border-[#334155] rounded-3xl p-5 space-y-4">
                    <div className="w-10 h-1 bg-[#334155] rounded-full mx-auto" />
                    <div className="flex items-center gap-3">
                      <div className="w-14 h-14 rounded-full bg-[#7C3AED] flex items-center justify-center text-xl font-bold">
                        A
                      </div>
                      <div>
                        <div className="text-lg font-extrabold">Ananya</div>
                        <div className="text-xs text-[#A78BFA]">★ 4.9 • Hindi, English</div>
                      </div>
                    </div>
                    <p className="text-xs text-[#94A3B8]">
                      Love late night chats, music, and lighthearted banter.
                    </p>
                    <div className="bg-[#0B0F19] border border-[#334155] rounded-xl p-3.5 space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-[#94A3B8]">Calling Rate</span>
                        <span className="text-[#F59E0B] font-bold">🪙 10 / min</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#94A3B8]">Your Wallet</span>
                        <span className="text-[#F59E0B] font-bold">🪙 120 (~12 mins)</span>
                      </div>
                      <div className="text-[10px] text-[#64748B]">
                        Billing starts only after audio connects. 0 coins if missed.
                      </div>
                    </div>
                    <button
                      onClick={() => setScreen('CALL_ACTIVE')}
                      className="w-full py-3.5 rounded-xl bg-[#10B981] font-bold text-sm"
                    >
                      Confirm & Start Audio Call
                    </button>
                    <button
                      onClick={() => setScreen('DISCOVER')}
                      className="w-full py-2 text-xs text-[#94A3B8] font-semibold"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {screen === 'CALL_ACTIVE' && (
                <div className="h-full flex flex-col justify-between py-4">
                  <div className="flex justify-between items-center">
                    <span className="px-3 py-1 rounded-full bg-[#151D2F] border border-[#334155] text-xs font-bold text-[#F59E0B]">
                      🪙 10/min
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-[#7C3AED]/20 text-[10px] font-bold text-[#A78BFA]">
                      Dev Audio Mode
                    </span>
                    <button className="px-3 py-1 rounded-full bg-[#151D2F] border border-[#EF4444] text-[#EF4444] text-xs font-bold flex items-center gap-1">
                      <ShieldAlert className="w-3 h-3" />
                      <span>Safety</span>
                    </button>
                  </div>

                  <div className="text-center space-y-3">
                    <div className="w-28 h-28 rounded-full border-2 border-[#10B981] p-2 mx-auto flex items-center justify-center bg-[#151D2F]">
                      <div className="w-full h-full rounded-full bg-[#7C3AED] flex items-center justify-center text-3xl font-extrabold">
                        A
                      </div>
                    </div>
                    <div className="text-2xl font-extrabold">Ananya</div>
                    <span className="inline-block px-4 py-1 rounded-full bg-[#10B981]/15 text-[#10B981] text-xs font-bold">
                      Connected • Audio active
                    </span>
                    <div className="text-4xl font-extrabold tabular-nums">01:24</div>
                    <div className="text-xs text-[#F59E0B] font-semibold">
                      Estimated usage: ~20 coins
                    </div>
                  </div>

                  <div className="flex justify-around items-center pb-4">
                    <button
                      onClick={() => setMuted(m => !m)}
                      className={`w-16 h-12 rounded-full border flex items-center justify-center ${
                        muted
                          ? 'bg-[#7C3AED] border-[#7C3AED]'
                          : 'bg-[#151D2F] border-[#334155]'
                      }`}
                    >
                      {muted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                    </button>
                    <button
                      onClick={() => setScreen('HISTORY')}
                      className="w-16 h-16 rounded-full bg-[#EF4444] flex items-center justify-center shadow-lg"
                    >
                      <PhoneOff className="w-6 h-6" />
                    </button>
                    <button
                      onClick={() => setSpeaker(s => !s)}
                      className={`w-16 h-12 rounded-full border flex items-center justify-center ${
                        speaker
                          ? 'bg-[#7C3AED] border-[#7C3AED]'
                          : 'bg-[#151D2F] border-[#334155]'
                      }`}
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {screen === 'INCOMING_CALL' && (
                <div className="h-full flex flex-col justify-center">
                  <div className="bg-[#151D2F] border border-[#7C3AED] rounded-3xl p-6 text-center space-y-3">
                    <div className="text-[11px] font-extrabold text-[#10B981] tracking-widest">
                      INCOMING AUDIO CALL
                    </div>
                    <div className="w-20 h-20 rounded-full bg-[#7C3AED] flex items-center justify-center text-2xl font-extrabold mx-auto">
                      R
                    </div>
                    <div className="text-xl font-extrabold">Rahul</div>
                    <div className="text-xs text-[#A78BFA] font-semibold">
                      Topic: Casual Chit-Chat
                    </div>
                    <div className="text-xs text-[#F59E0B] font-bold">
                      Rate: 🪙 10 coins/min
                    </div>
                    <div className="flex gap-3 pt-4">
                      <button
                        onClick={() => setScreen('DISCOVER')}
                        className="flex-1 py-3 rounded-xl bg-[#EF4444] font-bold text-sm"
                      >
                        Decline
                      </button>
                      <button
                        onClick={() => setScreen('CALL_ACTIVE')}
                        className="flex-1 py-3 rounded-xl bg-[#10B981] font-bold text-sm"
                      >
                        Accept
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {screen === 'HOST_WIZARD' && (
                <div className="space-y-3 pt-1">
                  <div className="text-[10px] font-extrabold text-[#A78BFA] tracking-widest">
                    HOST / LISTENER MODE
                  </div>
                  <div className="text-xl font-extrabold">Become a host</div>

                  {/* Mock Status Bar */}
                  <div className="flex gap-1 bg-[#151D2F] p-1 rounded-full border border-[#334155]">
                    {(['APPLY', 'PENDING', 'VERIFIED'] as const).map(st => (
                      <button
                        key={st}
                        onClick={() => setHostStatus(st)}
                        className={`flex-1 py-1 rounded-full text-[10px] font-bold ${
                          hostStatus === st ? 'bg-[#7C3AED] text-white' : 'text-[#94A3B8]'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>

                  {hostStatus === 'PENDING' ? (
                    <div className="bg-[#151D2F] border border-[#334155] rounded-2xl p-5 space-y-3">
                      <div className="font-bold text-base">Application under review</div>
                      <p className="text-xs text-[#94A3B8]">
                        Your profile must be approved by a moderator before it appears in discovery.
                      </p>
                    </div>
                  ) : hostStatus === 'VERIFIED' ? (
                    <div className="bg-[#151D2F] border border-[#10B981]/50 rounded-2xl p-5 space-y-3">
                      <div className="flex justify-between items-center">
                        <div>
                          <div className="font-bold text-base text-[#10B981]">Online</div>
                          <div className="text-xs text-[#94A3B8]">Ready to receive 1-on-1 calls</div>
                        </div>
                        <div className="w-11 h-6 rounded-full bg-[#7C3AED] p-1 flex justify-end">
                          <div className="w-4 h-4 rounded-full bg-white" />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-[#151D2F] border border-[#334155] rounded-2xl p-4 space-y-3">
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-bold text-[#A78BFA]">
                          Step {wizardStep} of 3
                        </div>
                        <div className="h-1.5 rounded-full bg-[#1E293B] overflow-hidden">
                          <div
                            className="h-full bg-[#7C3AED]"
                            style={{ width: `${(wizardStep / 3) * 100}%` }}
                          />
                        </div>
                      </div>

                      {wizardStep === 1 && (
                        <>
                          <div className="font-bold text-base">Topics & Introduction</div>
                          <div className="flex flex-wrap gap-1.5">
                            {TOPICS.slice(1).map(t => {
                              const active = selectedTopics.includes(t);
                              return (
                                <button
                                  key={t}
                                  onClick={() => toggleWizardTopic(t)}
                                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                                    active
                                      ? 'bg-[#7C3AED] border-[#7C3AED] text-white'
                                      : 'bg-[#0B0F19] border-[#334155] text-[#94A3B8]'
                                  }`}
                                >
                                  {t}
                                </button>
                              );
                            })}
                          </div>
                          <textarea
                            rows={3}
                            defaultValue="Friendly listener, love movies, gaming & late-night talks."
                            className="w-full bg-[#0B0F19] border border-[#334155] rounded-xl p-2.5 text-xs text-white"
                          />
                          <button
                            onClick={() => setWizardStep(2)}
                            className="w-full py-3 rounded-xl bg-[#7C3AED] font-bold text-xs"
                          >
                            Continue
                          </button>
                        </>
                      )}

                      {wizardStep === 2 && (
                        <>
                          <div className="font-bold text-base">Set Your Calling Rate</div>
                          <div className="grid grid-cols-4 gap-1.5">
                            {[5, 10, 15, 20].map(r => (
                              <button
                                key={r}
                                onClick={() => setWizardRate(r)}
                                className={`py-2 rounded-xl text-xs font-bold border ${
                                  wizardRate === r
                                    ? 'border-[#F59E0B] bg-[#F59E0B]/15 text-[#F59E0B]'
                                    : 'border-[#334155] bg-[#0B0F19] text-[#94A3B8]'
                                }`}
                              >
                                🪙 {r}
                              </button>
                            ))}
                          </div>
                          <div className="text-[11px] text-[#64748B]">
                            Rate is reviewed by a moderator before going live.
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => setWizardStep(1)}
                              className="px-4 py-2.5 rounded-xl bg-[#1E293B] text-xs font-semibold"
                            >
                              Back
                            </button>
                            <button
                              onClick={() => setWizardStep(3)}
                              className="flex-1 py-2.5 rounded-xl bg-[#7C3AED] text-xs font-bold"
                            >
                              Continue
                            </button>
                          </div>
                        </>
                      )}

                      {wizardStep === 3 && (
                        <>
                          <div className="font-bold text-base">Safety & Privacy Pledge</div>
                          <div className="bg-[#0B0F19] border border-[#334155] rounded-xl p-3 space-y-1.5 text-[11px] text-[#94A3B8]">
                            <div>• 100% Audio Only — No camera or real photos.</div>
                            <div>• Zero tolerance for harassment or explicit talk.</div>
                            <div>• Never share off-platform phone numbers.</div>
                          </div>
                          <button
                            onClick={() => setAgreed(a => !a)}
                            className="flex items-center gap-2 text-left text-[11px]"
                          >
                            <span
                              className={`w-4 h-4 rounded flex items-center justify-center border ${
                                agreed ? 'bg-[#7C3AED] border-[#7C3AED]' : 'border-[#334155]'
                              }`}
                            >
                              {agreed && <Check className="w-3 h-3" />}
                            </span>
                            <span>I confirm I am 18+ and agree to Host Guidelines.</span>
                          </button>
                          <div className="flex gap-2">
                            <button
                              onClick={() => setWizardStep(2)}
                              className="px-4 py-2.5 rounded-xl bg-[#1E293B] text-xs font-semibold"
                            >
                              Back
                            </button>
                            <button
                              onClick={() => {
                                setHostStatus('PENDING');
                                setWizardStep(1);
                              }}
                              className="flex-1 py-2.5 rounded-xl bg-[#7C3AED] text-xs font-bold"
                            >
                              Submit Application
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}

              {screen === 'WALLET' && (
                <div className="space-y-4 pt-1">
                  <div className="flex justify-between items-center">
                    <div className="text-xl font-extrabold">Caller Wallet</div>
                    <button
                      onClick={() => setScreen('DISCOVER')}
                      className="text-xs text-[#A78BFA] font-semibold flex items-center gap-1"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Back</span>
                    </button>
                  </div>
                  <div className="bg-[#151D2F] border border-[#F59E0B] rounded-2xl p-4 text-center space-y-2">
                    <div className="text-xs text-[#94A3B8]">Available Calling Coins</div>
                    <div className="text-3xl font-extrabold text-[#F59E0B]">🪙 120</div>
                    <div className="inline-block px-3 py-1 rounded-full bg-[#7C3AED] text-[11px] font-bold">
                      + Add 100 Dev Test Coins
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { title: 'Starter', coins: 50, price: 49 },
                      { title: 'Popular', coins: 120, price: 99 },
                      { title: 'Value', coins: 350, price: 249 },
                      { title: 'Mega', coins: 800, price: 499 },
                    ].map(p => (
                      <div key={p.title} className="bg-[#151D2F] border border-[#334155] rounded-xl p-3">
                        <div className="text-xs font-bold">{p.title}</div>
                        <div className="text-sm font-extrabold text-[#F59E0B]">🪙 {p.coins}</div>
                        <div className="text-[11px] text-[#94A3B8]">₹{p.price}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {screen === 'HISTORY' && (
                <div className="space-y-3 pt-1">
                  <div className="text-xl font-extrabold">Call History</div>
                  <div className="bg-[#151D2F] border border-[#334155] rounded-2xl p-3.5 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-sm">Ananya</span>
                      <span className="text-[10px] font-bold text-[#10B981]">COMPLETED</span>
                    </div>
                    <div className="text-xs text-[#94A3B8]">Outgoing • 1m 24s</div>
                    <div className="flex justify-between items-center pt-2 border-t border-[#1E293B]">
                      <span className="text-xs font-bold text-[#F59E0B]">Spent: 🪙 20</span>
                      <span className="px-3 py-1 rounded-full bg-[#7C3AED] text-[11px] font-bold flex items-center gap-1">
                        <Star className="w-3 h-3" /> Rate Call
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {screen === 'PROFILE' && (
                <div className="space-y-3 pt-1">
                  <div className="bg-[#151D2F] border border-[#334155] rounded-2xl p-4 text-center space-y-1.5">
                    <div className="w-14 h-14 rounded-full bg-[#7C3AED] flex items-center justify-center text-xl font-extrabold mx-auto">
                      A
                    </div>
                    <div className="text-lg font-extrabold">Aarav</div>
                    <div className="text-[11px] text-[#A78BFA] font-bold">Role: USER</div>
                  </div>
                  <div className="bg-[#151D2F] border border-[#334155] rounded-2xl p-4 space-y-2 text-xs">
                    <div className="font-bold text-sm">Edit Profile</div>
                    <div className="bg-[#0B0F19] border border-[#334155] rounded-xl p-2.5">Aarav</div>
                    <div className="bg-[#0B0F19] border border-[#334155] rounded-xl p-2.5">Hindi, English</div>
                  </div>
                  <div className="bg-[#EF4444]/15 border border-[#EF4444] rounded-xl py-2.5 text-center text-xs font-bold text-[#EF4444]">
                    Sign Out
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Tab Bar */}
            {screen !== 'AUTH' && screen !== 'SETUP' && screen !== 'CALL_ACTIVE' && screen !== 'INCOMING_CALL' && (
              <div className="bg-[#151D2F] border-t border-[#334155] px-2 py-2.5 flex justify-around">
                {(
                  [
                    { id: 'DISCOVER', label: 'Discover' },
                    { id: 'HISTORY', label: 'History' },
                    { id: 'HOST_WIZARD', label: 'Host / Earn' },
                    { id: 'PROFILE', label: 'Profile' },
                  ] as Array<{ id: MobileScreenId; label: string }>
                ).map(tab => {
                  const active = screen === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setScreen(tab.id)}
                      className="flex flex-col items-center gap-1"
                    >
                      <span
                        className={`text-[11px] font-bold ${
                          active ? 'text-[#A78BFA]' : 'text-[#64748B]'
                        }`}
                      >
                        {tab.label}
                      </span>
                      {active && <span className="w-5 h-0.5 rounded-full bg-[#7C3AED]" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
