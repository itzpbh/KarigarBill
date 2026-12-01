import { WifiOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { BillReviewStep } from './components/BillReviewStep';
import { ProfileModal } from './components/ProfileModal';
import { ReceiptStep } from './components/ReceiptStep';
import { RecentBillsList } from './components/RecentBillsList';
import { SummaryStrip } from './components/SummaryStrip';
import { TopBar } from './components/TopBar';
import { VoiceCaptureCard } from './components/VoiceCaptureCard';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import type {
  BillItem,
  Invoice,
  ParsedBillDraft,
  TechnicianProfile,
  VoiceLanguage,
} from './types';
import { parseBillFromSpeech } from './utils/billParser';
import { announcePaymentReceived, stopSpeaking } from './utils/speech';
import {
  getNextInvoiceNumber,
  loadInvoices,
  loadProfile,
  saveInvoices,
  saveProfile,
} from './utils/storage';

type FlowStep = 'capture' | 'review' | 'receipt';

export default function App() {
  const [profile, setProfile] = useState<TechnicianProfile>(() => loadProfile());
  const [invoices, setInvoices] = useState<Invoice[]>(() => loadInvoices());
  const [step, setStep] = useState<FlowStep>('capture');
  const [draft, setDraft] = useState<ParsedBillDraft | null>(null);
  const [activeInvoiceId, setActiveInvoiceId] = useState<string | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState<boolean>(
    () => !loadProfile().setupCompleted
  );

  const isOnline = useOnlineStatus();

  useEffect(() => {
    saveProfile(profile);
  }, [profile]);

  useEffect(() => {
    saveInvoices(invoices);
  }, [invoices]);

  const activeInvoice =
    invoices.find((inv) => inv.id === activeInvoiceId) ?? null;

  const handleTranscriptReady = async (transcript: string) => {
    setIsParsing(true);
    try {
      const parsed = await parseBillFromSpeech(transcript, profile);
      setDraft(parsed);
      setStep('review');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setIsParsing(false);
    }
  };

  const handleConfirmBill = (data: {
    customerName: string;
    items: BillItem[];
    totalAmount: number;
    rawTranscript: string;
    parsedBy: 'smart' | 'gemini' | 'groq';
  }) => {
    const newInvoice: Invoice = {
      id: `inv-${Date.now()}`,
      invoiceNumber: getNextInvoiceNumber(),
      customerName: data.customerName,
      customerPhone: '',
      items: data.items,
      totalAmount: data.totalAmount,
      status: 'pending',
      createdAt: new Date().toISOString(),
      rawTranscript: data.rawTranscript,
      parsedBy: data.parsedBy,
    };

    setInvoices((prev) => [newInvoice, ...prev]);
    setActiveInvoiceId(newInvoice.id);
    setDraft(null);
    setStep('receipt');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectInvoice = (invoice: Invoice) => {
    stopSpeaking();
    setActiveInvoiceId(invoice.id);
    setDraft(null);
    setStep('receipt');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteInvoice = (invoiceId: string) => {
    setInvoices((prev) => prev.filter((inv) => inv.id !== invoiceId));
    if (activeInvoiceId === invoiceId) {
      setActiveInvoiceId(null);
      setStep('capture');
    }
  };

  const handleUpdateCustomerPhone = (invoiceId: string, phone: string) => {
    setInvoices((prev) =>
      prev.map((inv) =>
        inv.id === invoiceId ? { ...inv, customerPhone: phone } : inv
      )
    );
  };

  const handleMarkPaid = (invoice: Invoice) => {
    const paidAt = new Date().toISOString();
    setInvoices((prev) =>
      prev.map((inv) =>
        inv.id === invoice.id ? { ...inv, status: 'paid', paidAt } : inv
      )
    );
    announcePaymentReceived(
      invoice.totalAmount,
      invoice.customerName,
      profile.language,
      isMuted
    );
  };

  const handleMarkPending = (invoice: Invoice) => {
    setInvoices((prev) =>
      prev.map((inv) =>
        inv.id === invoice.id
          ? { ...inv, status: 'pending', paidAt: undefined }
          : inv
      )
    );
  };

  const handleLanguageChange = (language: VoiceLanguage) => {
    setProfile((prev) => ({ ...prev, language }));
  };

  const handleSaveProfile = (updated: TechnicianProfile) => {
    setProfile(updated);
    setIsProfileOpen(false);
  };

  const handleCloseProfile = () => {
    if (!profile.setupCompleted) {
      setProfile((prev) => ({ ...prev, setupCompleted: true }));
    }
    setIsProfileOpen(false);
  };

  const handleGoHome = () => {
    stopSpeaking();
    setStep('capture');
    setDraft(null);
    setActiveInvoiceId(null);
  };

  return (
    <div className="min-h-dvh bg-[#F6F7F5] text-slate-900 flex flex-col">
      <a
        href="#main-workspace"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-slate-900 focus:px-4 focus:py-3 focus:text-white"
      >
        Skip to billing workspace
      </a>

      <TopBar
        isMuted={isMuted}
        onToggleMute={() => {
          stopSpeaking();
          setIsMuted((m) => !m);
        }}
        onOpenSettings={() => setIsProfileOpen(true)}
        onGoHome={handleGoHome}
      />

      {!isOnline && (
        <div
          role="status"
          className="border-b border-amber-300 bg-amber-50 px-4 py-2 text-center"
        >
          <p className="caption-3 inline-flex items-center gap-2 text-amber-950">
            <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Offline mode. Voice parsing and receipts are saved on this device.</span>
          </p>
        </div>
      )}

      <main
        id="main-workspace"
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:py-8"
      >
        {/* Mobile shows compact summary above voice capture on Home; Desktop shows 2-column split */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Primary Active Workspace Column */}
          <div className="flex min-w-0 flex-col gap-6 lg:col-span-7">
            {step === 'capture' && (
              <div className="lg:hidden">
                <SummaryStrip
                  invoices={invoices}
                  profile={profile}
                  onEditProfile={() => setIsProfileOpen(true)}
                />
              </div>
            )}

            {step === 'capture' && (
              <VoiceCaptureCard
                language={profile.language}
                isParsing={isParsing}
                onTranscriptReady={handleTranscriptReady}
                onChangeLanguage={handleLanguageChange}
              />
            )}

            {step === 'review' && draft && (
              <BillReviewStep
                draft={draft}
                language={profile.language}
                isMuted={isMuted}
                onToggleMute={() => setIsMuted((m) => !m)}
                onBack={handleGoHome}
                onConfirm={handleConfirmBill}
              />
            )}

            {step === 'receipt' && activeInvoice && (
              <ReceiptStep
                invoice={activeInvoice}
                profile={profile}
                onBackHome={handleGoHome}
                onUpdatePhone={handleUpdateCustomerPhone}
                onMarkPaid={handleMarkPaid}
                onMarkPending={handleMarkPending}
              />
            )}
          </div>

          {/* Right Column on Desktop (Summary + Recent Bills); Below on Mobile Home */}
          <aside
            className={`min-w-0 flex-col gap-6 lg:col-span-5 ${
              step !== 'capture' ? 'hidden lg:flex' : 'flex'
            }`}
          >
            <div className="hidden lg:block">
              <SummaryStrip
                invoices={invoices}
                profile={profile}
                onEditProfile={() => setIsProfileOpen(true)}
              />
            </div>

            <RecentBillsList
              invoices={invoices}
              activeInvoiceId={step === 'receipt' ? activeInvoiceId : null}
              onSelectInvoice={handleSelectInvoice}
              onDeleteInvoice={handleDeleteInvoice}
            />
          </aside>
        </div>
      </main>

      <footer className="mt-auto border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <p className="caption-4 text-slate-500">
            KarigarBill · All bills stored privately on your device
          </p>
          <p className="caption-4 text-slate-500">
            UPI QR works with Google Pay, PhonePe, Paytm, and BHIM
          </p>
        </div>
      </footer>

      <ProfileModal
        isOpen={isProfileOpen}
        isFirstLaunch={!profile.setupCompleted}
        profile={profile}
        onSave={handleSaveProfile}
        onClose={handleCloseProfile}
      />
    </div>
  );
}
