import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  IndianRupee,
  MessageCircle,
  Plus,
} from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Invoice, TechnicianProfile } from '../types';
import {
  buildUpiDeepLink,
  buildWhatsAppShareUrl,
  downloadReceiptPng,
} from '../utils/receiptExport';
import { formatBillTime, formatINR } from '../utils/storage';

interface ReceiptStepProps {
  invoice: Invoice;
  profile: TechnicianProfile;
  onBackHome: () => void;
  onUpdatePhone: (invoiceId: string, phone: string) => void;
  onMarkPaid: (invoice: Invoice) => void;
  onMarkPending: (invoice: Invoice) => void;
}

export function ReceiptStep({
  invoice,
  profile,
  onBackHome,
  onUpdatePhone,
  onMarkPaid,
  onMarkPending,
}: ReceiptStepProps) {
  const [phone, setPhone] = useState(invoice.customerPhone || '');
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);
  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    setPhone(invoice.customerPhone || '');
    setDownloadNotice(null);
  }, [invoice.id, invoice.customerPhone]);

  const upiLink = useMemo(
    () => buildUpiDeepLink(invoice, profile),
    [invoice, profile]
  );

  const whatsAppUrl = useMemo(
    () => buildWhatsAppShareUrl(invoice, profile, phone),
    [invoice, profile, phone]
  );

  useEffect(() => {
    const canvas = qrCanvasRef.current;
    if (!canvas) return;
    QRCode.toCanvas(canvas, upiLink, {
      width: 224,
      margin: 2,
      color: {
        dark: '#0F172A',
        light: '#FFFFFF',
      },
    }).catch(() => {});
  }, [upiLink]);

  const handlePhoneChange = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 10);
    setPhone(digits);
    onUpdatePhone(invoice.id, digits);
  };

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(profile.upiId);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleDownloadPng = async () => {
    setIsDownloading(true);
    setDownloadNotice(null);
    try {
      await downloadReceiptPng(invoice, profile);
      setDownloadNotice(`Receipt image saved for ${invoice.customerName}.`);
    } catch {
      setDownloadNotice('Could not save the receipt image. Please try again.');
    } finally {
      setIsDownloading(false);
    }
  };

  const isPaid = invoice.status === 'paid';

  return (
    <section aria-label="Digital receipt and UPI payment" className="flex flex-col gap-4">
      {/* Top navigation row */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackHome}
          className="button-sm inline-flex min-h-12 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-slate-900 transition-colors duration-300 ease-weighted hover:bg-slate-100 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          <span>New bill</span>
        </button>

        <span className="caption-4 text-slate-500">Step 3 of 3 · Digital receipt</span>
      </div>

      {/* Payment Verified Banner */}
      {isPaid && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 p-4"
        >
          <CheckCircle2
            className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700"
            aria-hidden="true"
          />
          <div>
            <p className="title-2 text-emerald-950">Payment verified</p>
            <p className="body-5 mt-0.5 text-emerald-900">
              {formatINR(invoice.totalAmount)} received from {invoice.customerName}
              {invoice.paidAt ? ` · ${formatBillTime(invoice.paidAt)}` : ''}.
            </p>
          </div>
        </div>
      )}

      {/* Visual Digital Receipt Card */}
      <article className="rounded-3xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="min-w-0">
            <h2 className="heading-5 text-slate-900">{profile.shopName}</h2>
            <p className="caption-2 mt-1 text-slate-600">
              {profile.trade} · <span className="font-mono">{invoice.invoiceNumber}</span> ·{' '}
              {formatBillTime(invoice.createdAt)}
            </p>
          </div>

          <div
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 ${
              isPaid ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-900'
            }`}
          >
            {isPaid ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span className="caption-3">{isPaid ? 'Paid' : 'Pending'}</span>
          </div>
        </div>

        {/* Customer */}
        <div className="mt-4">
          <p className="caption-4 text-slate-500">Billed to</p>
          <p className="heading-6 mt-1 text-slate-900">{invoice.customerName}</p>
        </div>

        {/* Itemized breakdown */}
        <div className="mt-6 border-t border-slate-100 pt-4">
          <p className="caption-4 text-slate-500">Work details</p>
          <ul className="mt-3 divide-y divide-slate-100">
            {invoice.items.map((item) => (
              <li
                key={item.id}
                className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0"
              >
                <span className="body-2 text-slate-900">{item.description}</span>
                {item.amount !== null && item.amount > 0 && (
                  <span className="body-1 font-mono tabular-nums shrink-0 text-slate-900">
                    {formatINR(item.amount)}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>

        {/* Bold Total Bar */}
        <div className="mt-6 flex items-center justify-between gap-4 rounded-2xl bg-slate-900 px-4 py-4 text-white">
          <span className="title-3 text-slate-200">Total payable</span>
          <span className="heading-4 font-mono tabular-nums text-white">
            {formatINR(invoice.totalAmount)}
          </span>
        </div>

        {/* Live Scannable UPI QR Section */}
        <div className="mt-6 flex flex-col items-center rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center">
          <p className="title-3 text-slate-900">
            {isPaid ? 'UPI payment QR (Paid)' : 'Scan with any UPI app to pay'}
          </p>
          <p className="caption-4 mt-1 text-slate-600">
            Google Pay · PhonePe · Paytm · BHIM
          </p>

          <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-3">
            <canvas
              ref={qrCanvasRef}
              aria-label={`UPI QR code to pay ${formatINR(invoice.totalAmount)} to ${profile.upiId}`}
              className="block h-56 w-56"
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <span className="body-5 font-mono text-slate-800">{profile.upiId}</span>
            <button
              type="button"
              onClick={handleCopyUpi}
              className="button-xsm inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-slate-800 transition-colors duration-300 ease-weighted hover:bg-slate-100 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            >
              {copiedUpi ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                  <span className="text-emerald-700">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy UPI ID</span>
                </>
              )}
            </button>
          </div>
        </div>
      </article>

      {/* Primary Action Stack: WhatsApp, Download PNG, Simulate Payment */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4">
        {/* WhatsApp Phone + Send Button */}
        <div>
          <label htmlFor="customer-wa-phone" className="title-4 block text-slate-700">
            Customer WhatsApp number (optional, 10 digits)
          </label>
          <div className="mt-2 flex items-center gap-2">
            <span className="body-1 font-mono flex min-h-14 items-center rounded-xl border border-slate-200 bg-slate-50 px-3 text-slate-700">
              +91
            </span>
            <input
              id="customer-wa-phone"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              value={phone}
              onChange={(e) => handlePhoneChange(e.target.value)}
              placeholder="98480 12345"
              className="title-2 font-mono tabular-nums min-h-14 flex-1 rounded-xl border border-slate-300 bg-white px-4 text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            />
          </div>
          <a
            href={whatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="button-lg mt-3 flex min-h-14 w-full items-center justify-center gap-3 rounded-2xl bg-emerald-600 px-6 text-white transition-colors duration-300 ease-weighted hover:bg-emerald-700 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
          >
            <MessageCircle className="h-6 w-6 shrink-0" aria-hidden="true" />
            <span>Send Bill on WhatsApp</span>
          </a>
        </div>

        {/* Download Receipt Image (PNG) */}
        <button
          type="button"
          onClick={handleDownloadPng}
          disabled={isDownloading}
          className="button-md flex min-h-14 w-full items-center justify-center gap-3 rounded-2xl border border-slate-300 bg-white px-6 text-slate-900 transition-colors duration-300 ease-weighted hover:bg-slate-100 active:scale-[0.98] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
        >
          <Download className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{isDownloading ? 'Saving receipt image...' : 'Download Receipt Image'}</span>
        </button>

        {downloadNotice && (
          <p role="status" className="caption-1 text-center text-emerald-800">
            {downloadNotice}
          </p>
        )}

        {/* Simulate Customer Payment / Toggle Status */}
        {!isPaid ? (
          <button
            type="button"
            onClick={() => onMarkPaid(invoice)}
            className="button-lg flex min-h-14 w-full items-center justify-center gap-3 rounded-2xl bg-amber-600 px-6 text-white transition-colors duration-300 ease-weighted hover:bg-amber-700 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 focus-visible:ring-offset-2"
          >
            <IndianRupee className="h-6 w-6 shrink-0" aria-hidden="true" />
            <span>Simulate Customer Payment</span>
          </button>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onBackHome}
              className="button-md flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 text-white transition-colors duration-300 ease-weighted hover:bg-slate-800 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
            >
              <Plus className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>Create next bill</span>
            </button>
            <button
              type="button"
              onClick={() => onMarkPending(invoice)}
              className="button-sm flex min-h-14 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 px-4 text-slate-700 transition-colors duration-300 ease-weighted hover:bg-slate-100 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
            >
              Mark as pending
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
