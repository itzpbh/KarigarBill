import {
  ArrowLeft,
  CheckCircle2,
  Plus,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { BillItem, ParsedBillDraft, VoiceLanguage } from '../types';
import { buildBillReadbackText, speakText, stopSpeaking } from '../utils/speech';
import { formatINR } from '../utils/storage';

interface BillReviewStepProps {
  draft: ParsedBillDraft;
  language: VoiceLanguage;
  isMuted: boolean;
  onToggleMute: () => void;
  onBack: () => void;
  onConfirm: (data: {
    customerName: string;
    items: BillItem[];
    totalAmount: number;
    rawTranscript: string;
    parsedBy: 'smart' | 'gemini' | 'groq';
  }) => void;
}

export function BillReviewStep({
  draft,
  language,
  isMuted,
  onToggleMute,
  onBack,
  onConfirm,
}: BillReviewStepProps) {
  const [customerName, setCustomerName] = useState(draft.customerName);
  const [items, setItems] = useState<BillItem[]>(draft.items);
  const [totalAmount, setTotalAmount] = useState<string>(
    draft.totalAmount > 0 ? String(draft.totalAmount) : ''
  );
  const [validationError, setValidationError] = useState<string | null>(null);

  const numericTotal = useMemo(() => {
    const parsed = parseFloat(totalAmount);
    return Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed) : 0;
  }, [totalAmount]);

  const readbackText = useMemo(
    () => buildBillReadbackText(customerName.trim() || 'Customer', items, numericTotal),
    [customerName, items, numericTotal]
  );

  // Immediately read parsed bill aloud upon arriving at Step 2
  useEffect(() => {
    const initialSentence = buildBillReadbackText(
      draft.customerName,
      draft.items,
      draft.totalAmount
    );
    speakText(initialSentence, language, isMuted);
    return () => {
      stopSpeaking();
    };
    // Only auto-read once when draft loads
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft]);

  const handleItemDescriptionChange = (id: string, value: string) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, description: value } : item))
    );
  };

  const handleItemAmountChange = (id: string, rawVal: string) => {
    const cleaned = rawVal.replace(/[^0-9]/g, '');
    const parsed = cleaned ? parseInt(cleaned, 10) : null;

    setItems((prev) => {
      const next = prev.map((item) =>
        item.id === id ? { ...item, amount: parsed } : item
      );
      const pricedItems = next.filter((it) => it.amount !== null && it.amount > 0);
      if (pricedItems.length > 0) {
        const sum = pricedItems.reduce((acc, it) => acc + (it.amount ?? 0), 0);
        setTotalAmount(String(sum));
      }
      return next;
    });
  };

  const handleAddItem = () => {
    setItems((prev) => [
      ...prev,
      {
        id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        description: '',
        amount: null,
      },
    ]);
  };

  const handleRemoveItem = (id: string) => {
    setItems((prev) => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((item) => item.id !== id);
      const pricedItems = next.filter((it) => it.amount !== null && it.amount > 0);
      if (pricedItems.length > 0) {
        setTotalAmount(String(pricedItems.reduce((acc, it) => acc + (it.amount ?? 0), 0)));
      }
      return next;
    });
  };

  const handleReplay = () => {
    speakText(readbackText, language, false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = customerName.trim();
    const cleanedItems = items
      .map((item) => ({
        ...item,
        description: item.description.trim(),
      }))
      .filter((item) => item.description.length > 0);

    if (!cleanedName) {
      setValidationError('Please enter the customer name before generating the bill.');
      return;
    }

    if (cleanedItems.length === 0) {
      setValidationError('Please include at least one work item.');
      return;
    }

    if (numericTotal <= 0) {
      setValidationError('Please enter a total amount greater than zero.');
      return;
    }

    setValidationError(null);
    stopSpeaking();
    onConfirm({
      customerName: cleanedName,
      items: cleanedItems,
      totalAmount: numericTotal,
      rawTranscript: draft.rawTranscript,
      parsedBy: draft.parsedBy,
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-4 pb-24 lg:pb-0"
      aria-label="Review and edit bill"
    >
      <div className="rounded-3xl border border-slate-200 bg-white p-6">
        {/* Step header */}
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              onBack();
            }}
            className="button-sm inline-flex min-h-12 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-slate-800 transition-colors duration-300 ease-weighted hover:bg-slate-100 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            <span>Speak again</span>
          </button>

          <span className="caption-4 text-slate-500">
            Step 2 of 3 · {draft.parsedBy === 'smart' ? 'Offline parser' : `${draft.parsedBy.toUpperCase()} AI`}
          </span>
        </div>

        <h2 className="heading-5 mt-6 text-slate-900">Confirm bill details</h2>

        {draft.notice && (
          <p className="body-5 mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-950">
            {draft.notice}
          </p>
        )}

        {/* Voice Readback Bar */}
        <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="caption-3 text-emerald-900">Voice confirmation readback</p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleReplay}
                className="button-sm inline-flex min-h-11 items-center gap-2 rounded-lg bg-emerald-700 px-3 text-white transition-colors duration-300 ease-weighted hover:bg-emerald-800 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
              >
                <Volume2 className="h-4 w-4" aria-hidden="true" />
                <span>Replay voice</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  stopSpeaking();
                  onToggleMute();
                }}
                aria-label={isMuted ? 'Unmute voice' : 'Mute voice'}
                className="button-sm inline-flex min-h-11 items-center gap-2 rounded-lg border border-emerald-300 bg-white px-3 text-emerald-900 transition-colors duration-300 ease-weighted hover:bg-emerald-100 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
              >
                {isMuted ? (
                  <>
                    <VolumeX className="h-4 w-4" aria-hidden="true" />
                    <span>Muted</span>
                  </>
                ) : (
                  <span>Mute</span>
                )}
              </button>
            </div>
          </div>
          <p className="body-5 mt-2 text-emerald-950">&ldquo;{readbackText}&rdquo;</p>
        </div>

        {/* Quick Edit Fields */}
        <div className="mt-6 space-y-6">
          <div>
            <label htmlFor="edit-customer-name" className="title-4 block text-slate-700">
              Customer name
            </label>
            <input
              id="edit-customer-name"
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Ramesh garu"
              className="title-1 mt-2 min-h-14 w-full rounded-xl border border-slate-300 bg-white px-4 text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="title-4 text-slate-700">Work items</span>
              <button
                type="button"
                onClick={handleAddItem}
                className="button-sm inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-emerald-700 transition-colors duration-300 ease-weighted hover:bg-emerald-50 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add item</span>
              </button>
            </div>

            <div className="mt-2 space-y-3">
              {items.map((item, idx) => (
                <div
                  key={item.id}
                  className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3"
                >
                  <input
                    type="text"
                    aria-label={`Item ${idx + 1} description`}
                    value={item.description}
                    onChange={(e) => handleItemDescriptionChange(item.id, e.target.value)}
                    placeholder="Work description"
                    className="body-2 min-h-14 flex-1 rounded-xl border border-slate-300 bg-white px-4 text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                  />

                  <div className="flex items-center gap-2">
                    <div className="relative flex-1 sm:w-32">
                      <span
                        aria-hidden="true"
                        className="body-1 pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-slate-500"
                      >
                        ₹
                      </span>
                      <input
                        type="text"
                        inputMode="numeric"
                        aria-label={`Item ${idx + 1} amount in rupees`}
                        value={item.amount !== null ? String(item.amount) : ''}
                        onChange={(e) => handleItemAmountChange(item.id, e.target.value)}
                        placeholder="Optional"
                        className="body-1 font-mono tabular-nums min-h-14 w-full rounded-xl border border-slate-300 bg-white pl-8 pr-3 text-slate-900 placeholder:font-sans placeholder:text-sm placeholder:font-normal placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                      />
                    </div>

                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(item.id)}
                        aria-label={`Remove item ${idx + 1}`}
                        className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition-colors duration-300 ease-weighted hover:border-red-200 hover:bg-red-50 hover:text-red-700 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                      >
                        <Trash2 className="h-5 w-5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="edit-total-amount" className="title-4 block text-slate-700">
              Total amount (Rupees)
            </label>
            <div className="relative mt-2">
              <span
                aria-hidden="true"
                className="heading-5 pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-mono text-slate-600"
              >
                ₹
              </span>
              <input
                id="edit-total-amount"
                type="text"
                inputMode="numeric"
                value={totalAmount}
                onChange={(e) => setTotalAmount(e.target.value.replace(/[^0-9]/g, ''))}
                placeholder="0"
                className="heading-4 font-mono tabular-nums min-h-16 w-full rounded-2xl border-2 border-slate-900 bg-white pl-12 pr-4 text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
              />
            </div>
            <p className="caption-4 mt-2 text-slate-500">
              Final bill value: <span className="font-mono font-semibold text-slate-900">{formatINR(numericTotal)}</span>
            </p>
          </div>

          {validationError && (
            <p role="alert" className="body-4 rounded-xl border border-red-200 bg-red-50 p-3 text-red-800">
              {validationError}
            </p>
          )}
        </div>

        {/* Desktop inline CTA */}
        <div className="mt-6 hidden lg:block">
          <button
            type="submit"
            className="button-lg flex min-h-16 w-full items-center justify-center gap-3 rounded-2xl bg-emerald-600 px-6 text-white transition-colors duration-300 ease-weighted hover:bg-emerald-700 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
          >
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            <span>Confirm & Generate Bill ({formatINR(numericTotal)})</span>
          </button>
        </div>
      </div>

      {/* Mobile bottom anchored primary action for one handed thumb use */}
      <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 bg-white/95 p-4 backdrop-blur-md lg:hidden">
        <button
          type="submit"
          className="button-lg flex min-h-14 w-full items-center justify-center gap-3 rounded-2xl bg-emerald-600 px-6 text-white transition-colors duration-300 ease-weighted hover:bg-emerald-700 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
        >
          <CheckCircle2 className="h-6 w-6 shrink-0" aria-hidden="true" />
          <span>Confirm & Generate Bill</span>
        </button>
      </div>
    </form>
  );
}
