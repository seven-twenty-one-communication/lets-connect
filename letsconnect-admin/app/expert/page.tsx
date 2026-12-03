'use client';

import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Headphones,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
  AlertCircle,
  BadgeCheck,
} from 'lucide-react';

const REGIONAL_LANGUAGES = [
  'Hindi',
  'Bengali',
  'Telugu',
  'Tamil',
  'Kannada',
  'Malayalam',
  'Punjabi',
  'Odia',
  'Gujarati',
  'English',
  'Other',
];

const TIME_SLOTS = [
  { id: '12am to 6am', label: '12:00 AM – 6:00 AM' },
  { id: '6am to 12pm', label: '6:00 AM – 12:00 PM' },
  { id: '12pm to 6pm', label: '12:00 PM – 6:00 PM' },
  { id: '6pm to 12am', label: '6:00 PM – 12:00 AM' },
];

const FAQS = [
  {
    q: 'What happens after I apply?',
    a: 'Your application enters our review queue. Once reviewed, our onboarding team reaches out on your registered WhatsApp number with next steps.',
  },
  {
    q: 'Do I have to show my face or video?',
    a: 'Never. Connecto is 100% audio-only with expressive 3D/AI avatars so your face and phone number stay completely private.',
  },
  {
    q: 'Can I choose my preferred time window?',
    a: 'Yes. Selecting a shift helps us understand when you prefer to be online. Inside the app, you can toggle Online or Offline anytime.',
  },
  {
    q: 'Is my application automatically approved?',
    a: 'No. Every host profile is reviewed for safety and quality before becoming visible to callers.',
  },
];

type PreviewMode = 'FORM' | 'SUBMITTED' | 'APPROVED';

export default function ExpertPortalPage() {
  const [previewMode, setPreviewMode] = useState<PreviewMode>('FORM');
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [gender, setGender] = useState('');
  const [language, setLanguage] = useState('');
  const [timeSlot, setTimeSlot] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const isNameValid = /^[a-zA-Z\s]{3,50}$/.test(fullName.trim());
  const isPhoneValid = /^[6-9]\d{9}$/.test(phoneNumber);
  const isFormValid =
    isNameValid && isPhoneValid && gender !== '' && language !== '' && timeSlot !== '';

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isFormValid || isSubmitting) return;

    setIsSubmitting(true);
    setErrorMessage('');

    try {
      const apiBaseUrl =
        process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080/api/v1';
      const res = await fetch(`${apiBaseUrl}/user/web/expert-leads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          phoneNumber: phoneNumber.trim(),
          gender,
          primaryLanguage: language,
          preferredSlot: timeSlot,
        }),
      });

      if (res.ok) {
        setPreviewMode('SUBMITTED');
      } else {
        const data = await res.json().catch(() => ({}));
        setErrorMessage(
          data.message || 'Unable to submit right now. Please check your details.',
        );
      }
    } catch {
      // Mock UI fallback when backend isn't running locally
      setPreviewMode('SUBMITTED');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0F19] text-[#F8FAFC] flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-50 bg-[#0B0F19]/90 backdrop-blur-md border-b border-[#334155]/60 px-6 py-4">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#7C3AED] to-[#EC4899] flex items-center justify-center font-extrabold text-lg text-white shadow-lg shadow-violet-600/25">
              C
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-extrabold tracking-tight text-white">
                Connecto
              </span>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#7C3AED]/20 text-[#A78BFA] border border-[#7C3AED]/40">
                Host Portal
              </span>
            </div>
          </div>

          {/* Mock State Preview Switcher */}
          <div className="flex items-center gap-1.5 bg-[#151D2F] p-1 rounded-full border border-[#334155]">
            <span className="text-[11px] text-[#94A3B8] px-2.5 font-semibold hidden sm:inline">
              Mock UI State:
            </span>
            {(
              [
                { id: 'FORM', label: 'Apply Form' },
                { id: 'SUBMITTED', label: 'Submitted' },
                { id: 'APPROVED', label: 'Approved' },
              ] as Array<{ id: PreviewMode; label: string }>
            ).map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPreviewMode(tab.id)}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition ${
                  previewMode === tab.id
                    ? 'bg-[#7C3AED] text-white'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Main Hero + Compact 3-Row Form */}
      <main className="flex-1 px-6 pt-14 pb-20 relative overflow-hidden">
        <div className="absolute top-10 left-1/2 -translate-x-1/2 w-[540px] h-[360px] bg-[#7C3AED]/15 blur-[130px] pointer-events-none rounded-full" />

        <div className="max-w-2xl mx-auto text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#151D2F] border border-[#334155] text-[#A78BFA] text-xs font-semibold mb-6">
            <Sparkles className="w-3.5 h-3.5 text-[#EC4899]" />
            <span>100% Audio-Only • Private 3D Avatars • Flexible Shifts</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white">
            Start your journey!
          </h1>
          <p className="text-base sm:text-xl text-[#94A3B8] font-medium mt-4 mb-10 max-w-xl mx-auto">
            Connect with people across India through meaningful one-to-one audio conversations on your own schedule.
          </p>

          {/* Form / State Card */}
          <div className="max-w-md mx-auto bg-[#151D2F]/90 border border-[#334155] rounded-3xl p-6 sm:p-8 shadow-2xl text-left">
            {previewMode === 'SUBMITTED' ? (
              <div className="text-center py-6 space-y-4">
                <div className="w-16 h-16 rounded-full bg-[#10B981]/15 border border-[#10B981]/40 text-[#10B981] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h2 className="text-2xl font-bold text-white">Application Received!</h2>
                <p className="text-sm text-[#94A3B8] leading-relaxed">
                  Thank you{fullName ? `, ${fullName}` : ''}. Your host application is now in review. Our team will contact you on WhatsApp
                  {phoneNumber ? ` (+91 ${phoneNumber})` : ''} with next steps.
                </p>
                <button
                  type="button"
                  onClick={() => setPreviewMode('FORM')}
                  className="mt-2 px-6 py-2.5 rounded-full bg-[#1E293B] hover:bg-[#334155] text-sm font-semibold text-white transition"
                >
                  Back to Form
                </button>
              </div>
            ) : previewMode === 'APPROVED' ? (
              <div className="text-center py-6 space-y-4">
                <div className="w-16 h-16 rounded-full bg-[#7C3AED]/20 border border-[#7C3AED]/50 text-[#A78BFA] flex items-center justify-center mx-auto">
                  <BadgeCheck className="w-8 h-8" />
                </div>
                <h2 className="text-2xl font-bold text-white">Host Profile Approved!</h2>
                <p className="text-sm text-[#94A3B8] leading-relaxed">
                  You are verified to go live. Download the Connecto mobile app, sign in with your registered mobile number, and toggle{' '}
                  <strong className="text-white">Online</strong> under the <strong className="text-[#A78BFA]">Host / Earn</strong> tab.
                </p>
                <div className="pt-2">
                  <span className="inline-block px-5 py-2.5 rounded-full bg-[#7C3AED] text-white text-sm font-bold">
                    Open Mobile App → Host Tab
                  </span>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {errorMessage && (
                  <div className="p-3 rounded-xl bg-red-950/60 border border-red-700/60 flex items-center gap-2 text-xs text-red-300">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                {/* Row 1: Full Name */}
                <div>
                  <input
                    type="text"
                    placeholder="Full Name"
                    value={fullName}
                    onChange={e => setFullName(e.target.value)}
                    maxLength={50}
                    className="w-full bg-[#0B0F19] border-2 border-[#334155] focus:border-[#7C3AED] rounded-xl px-4 py-3 text-base text-white placeholder-[#64748B] focus:outline-none transition"
                    required
                  />
                  {fullName && !isNameValid && (
                    <p className="text-[11px] text-[#EC4899] mt-1">
                      Enter 3–50 letters (spaces allowed).
                    </p>
                  )}
                </div>

                {/* Row 2: Mobile Number + Gender */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <input
                      type="tel"
                      placeholder="10-digit Mobile"
                      value={phoneNumber}
                      onChange={e => {
                        const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                        setPhoneNumber(val);
                      }}
                      className="w-full bg-[#0B0F19] border-2 border-[#334155] focus:border-[#7C3AED] rounded-xl px-4 py-3 text-base text-white placeholder-[#64748B] focus:outline-none transition"
                      required
                    />
                    {phoneNumber && !isPhoneValid && (
                      <p className="text-[11px] text-[#EC4899] mt-1">
                        Valid 10-digit Indian number.
                      </p>
                    )}
                  </div>

                  <div className="relative">
                    <select
                      value={gender}
                      onChange={e => setGender(e.target.value)}
                      className="w-full appearance-none bg-[#0B0F19] border-2 border-[#334155] focus:border-[#7C3AED] rounded-xl px-4 py-3 pr-10 text-base text-white focus:outline-none transition"
                      required
                    >
                      <option value="" disabled>
                        Gender
                      </option>
                      <option value="Female">Female</option>
                      <option value="Male">Male</option>
                      <option value="Other">Other</option>
                    </select>
                    <ChevronDown className="w-4 h-4 text-[#94A3B8] pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
                  </div>
                </div>

                {/* Row 3: Language + Time Slot */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="relative">
                    <select
                      value={language}
                      onChange={e => setLanguage(e.target.value)}
                      className="w-full appearance-none bg-[#0B0F19] border-2 border-[#334155] focus:border-[#7C3AED] rounded-xl px-4 py-3 pr-10 text-base text-white focus:outline-none transition"
                      required
                    >
                      <option value="" disabled>
                        Language
                      </option>
                      {REGIONAL_LANGUAGES.map(lang => (
                        <option key={lang} value={lang}>
                          {lang}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-[#94A3B8] pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
                  </div>

                  <div className="relative">
                    <select
                      value={timeSlot}
                      onChange={e => setTimeSlot(e.target.value)}
                      className="w-full appearance-none bg-[#0B0F19] border-2 border-[#334155] focus:border-[#7C3AED] rounded-xl px-4 py-3 pr-10 text-base text-white focus:outline-none transition"
                      required
                    >
                      <option value="" disabled>
                        Time Slot
                      </option>
                      {TIME_SLOTS.map(slot => (
                        <option key={slot.id} value={slot.id}>
                          {slot.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-[#94A3B8] pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
                  </div>
                </div>

                {/* Submit Pill CTA */}
                <div className="pt-3 flex justify-center">
                  <button
                    type="submit"
                    disabled={!isFormValid || isSubmitting}
                    className={`w-full sm:w-60 py-3.5 px-6 rounded-full text-lg font-bold text-white flex items-center justify-center gap-2 transition ${
                      isFormValid && !isSubmitting
                        ? 'bg-[#7C3AED] hover:bg-[#6D28D9] shadow-lg shadow-violet-600/30 cursor-pointer'
                        : 'bg-[#334155] text-[#94A3B8] cursor-not-allowed'
                    }`}
                  >
                    <span>{isSubmitting ? 'Submitting…' : 'Submit'}</span>
                    {!isSubmitting && <ArrowRight className="w-4 h-4" />}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Safety & Privacy Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-14 text-left">
            {[
              {
                icon: Headphones,
                title: '100% Audio Only',
                desc: 'One-to-one voice calls with zero camera or video.',
              },
              {
                icon: LockKeyhole,
                title: '3D Avatar Privacy',
                desc: 'Your real photo and phone number are never shown.',
              },
              {
                icon: ShieldCheck,
                title: 'Review-First Safety',
                desc: 'Every host is verified before going live on discovery.',
              },
            ].map(item => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="p-5 rounded-2xl bg-[#151D2F]/80 border border-[#334155]/80 space-y-2"
                >
                  <Icon className="w-5 h-5 text-[#A78BFA]" />
                  <h3 className="font-bold text-sm text-white">{item.title}</h3>
                  <p className="text-xs text-[#94A3B8] leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>

          {/* FAQ Accordion */}
          <div className="mt-14 text-left space-y-3">
            <h2 className="text-xl font-bold text-white text-center mb-4">
              Frequently Asked Questions
            </h2>
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={faq.q}
                  className="rounded-2xl bg-[#151D2F] border border-[#334155]/80 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-5 py-4 flex items-center justify-between text-left text-sm font-semibold text-white"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#94A3B8] transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-xs text-[#94A3B8] leading-relaxed">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-black/60 border-t border-[#334155]/50 px-6 py-8 text-xs text-[#64748B]">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Clock3 className="w-4 h-4 text-[#7C3AED]" />
            <span>Connecto — 100% Real Friendships & Audio Companionship</span>
          </div>
          <div className="flex items-center gap-5">
            <a href="#" className="hover:text-white transition">Terms</a>
            <a href="#" className="hover:text-white transition">Privacy</a>
            <span>support@connecto.live</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
