import { Check, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  TRADES,
  VOICE_LANGUAGES,
  type AIProvider,
  type TechnicianProfile,
  type Trade,
  type VoiceLanguage,
} from '../types';

interface ProfileModalProps {
  isOpen: boolean;
  isFirstLaunch: boolean;
  profile: TechnicianProfile;
  onSave: (updated: TechnicianProfile) => void;
  onClose: () => void;
}

export function ProfileModal({
  isOpen,
  isFirstLaunch,
  profile,
  onSave,
  onClose,
}: ProfileModalProps) {
  const [shopName, setShopName] = useState(profile.shopName);
  const [trade, setTrade] = useState<Trade>(profile.trade);
  const [upiId, setUpiId] = useState(profile.upiId);
  const [language, setLanguage] = useState<VoiceLanguage>(profile.language);
  const [aiProvider, setAiProvider] = useState<AIProvider>(profile.aiProvider);
  const [apiKey, setApiKey] = useState(profile.apiKey);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setShopName(profile.shopName);
      setTrade(profile.trade);
      setUpiId(profile.upiId);
      setLanguage(profile.language);
      setAiProvider(profile.aiProvider);
      setApiKey(profile.apiKey);
      setError(null);
    }
  }, [isOpen, profile]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedShop = shopName.trim();
    const trimmedUpi = upiId.trim();

    if (!trimmedShop) {
      setError('Please enter your name or shop name.');
      return;
    }

    if (!trimmedUpi || !trimmedUpi.includes('@')) {
      setError('Please enter a valid UPI ID such as venkat.karigar@upi.');
      return;
    }

    setError(null);
    onSave({
      shopName: trimmedShop,
      trade,
      upiId: trimmedUpi,
      language,
      aiProvider,
      apiKey: aiProvider === 'none' ? '' : apiKey.trim(),
      setupCompleted: true,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/55 p-0 sm:p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
    >
      <div className="flex max-h-[92dvh] w-full max-w-lg flex-col rounded-t-3xl sm:rounded-3xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 p-6 pb-4">
          <div>
            <h2 id="profile-modal-title" className="heading-5 text-slate-900">
              {isFirstLaunch ? 'Quick shop setup' : 'Profile & settings'}
            </h2>
            <p className="body-6 mt-1 text-slate-600">
              Printed on every digital receipt and used to generate your live UPI QR.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile settings"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-slate-600 transition-colors duration-300 ease-weighted hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <X className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form id="profile-settings-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          <div>
            <label htmlFor="profile-shop-name" className="title-4 block text-slate-800">
              Your name or shop name
            </label>
            <input
              id="profile-shop-name"
              type="text"
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              placeholder="Venkat Electricals"
              className="title-2 mt-2 min-h-14 w-full rounded-xl border border-slate-300 bg-white px-4 text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            />
          </div>

          <div>
            <span className="title-4 block text-slate-800">Your trade</span>
            <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-2">
              {TRADES.map((item) => {
                const selected = trade === item;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setTrade(item)}
                    className={`button-sm min-h-12 rounded-xl border px-3 text-center transition-colors duration-300 ease-weighted active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                      selected
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="profile-upi-id" className="title-4 block text-slate-800">
              UPI ID for receiving payments
            </label>
            <input
              id="profile-upi-id"
              type="text"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              placeholder="venkat.karigar@upi"
              className="title-2 font-mono mt-2 min-h-14 w-full rounded-xl border border-slate-300 bg-white px-4 text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            />
          </div>

          <div>
            <span className="title-4 block text-slate-800">Preferred voice language</span>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {VOICE_LANGUAGES.map((lang) => {
                const selected = language === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => setLanguage(lang.code)}
                    className={`flex min-h-14 flex-col items-start justify-center rounded-xl border px-4 py-2 text-left transition-colors duration-300 ease-weighted active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                      selected
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                        : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    <span className="button-sm">{lang.nativeLabel}</span>
                    <span className="caption-5 text-slate-500">{lang.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional External AI Key Section */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <span className="title-4 block text-slate-900">
              Bill parsing engine (optional)
            </span>
            <p className="caption-2 mt-1 text-slate-600">
              Works out of the box offline with built in smart parsing if left blank. Optionally connect a free Gemini or Groq key for complex multilingual sentences.
            </p>

            <div className="mt-3 grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'none', label: 'Built in' },
                  { id: 'gemini', label: 'Gemini' },
                  { id: 'groq', label: 'Groq' },
                ] as Array<{ id: AIProvider; label: string }>
              ).map((option) => {
                const active = aiProvider === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setAiProvider(option.id)}
                    className={`button-sm min-h-11 rounded-lg border px-2 transition-colors duration-300 ease-weighted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                      active
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            {aiProvider !== 'none' && (
              <div className="mt-3">
                <label htmlFor="profile-api-key" className="caption-3 block text-slate-700">
                  {aiProvider === 'gemini' ? 'Free Gemini API key' : 'Free Groq API key'} (stored locally on this device)
                </label>
                <input
                  id="profile-api-key"
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="Paste key or leave blank to use offline parser"
                  className="body-5 font-mono mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                />
              </div>
            )}
          </div>

          {error && (
            <p role="alert" className="body-4 rounded-xl border border-red-200 bg-red-50 p-3 text-red-800">
              {error}
            </p>
          )}
        </form>

        {/* Pinned Footer Actions */}
        <div className="border-t border-slate-200 p-4 sm:p-6 flex flex-col sm:flex-row gap-3">
          {isFirstLaunch && (
            <button
              type="button"
              onClick={onClose}
              className="button-md min-h-14 rounded-2xl border border-slate-300 bg-white px-6 text-slate-800 transition-colors duration-300 ease-weighted hover:bg-slate-100 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
            >
              Use defaults
            </button>
          )}
          <button
            type="submit"
            form="profile-settings-form"
            className="button-lg flex min-h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-6 text-white transition-colors duration-300 ease-weighted hover:bg-emerald-700 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
          >
            <Check className="h-5 w-5" aria-hidden="true" />
            <span>{isFirstLaunch ? 'Save & Start Billing' : 'Save Profile'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
