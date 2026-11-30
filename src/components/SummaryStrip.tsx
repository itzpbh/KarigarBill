import type { Invoice, TechnicianProfile } from '../types';
import { formatINR, isToday } from '../utils/storage';

interface SummaryStripProps {
  invoices: Invoice[];
  profile: TechnicianProfile;
  onEditProfile: () => void;
}

export function SummaryStrip({
  invoices,
  profile,
  onEditProfile,
}: SummaryStripProps) {
  const todayEarnings = invoices
    .filter((inv) => inv.status === 'paid' && isToday(inv.paidAt || inv.createdAt))
    .reduce((sum, inv) => sum + inv.totalAmount, 0);

  const paidCount = invoices.filter((inv) => inv.status === 'paid').length;
  const pendingCount = invoices.filter((inv) => inv.status === 'pending').length;

  return (
    <section
      aria-label="Today summary"
      className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
        <div className="min-w-0">
          <p className="title-2 truncate text-slate-900">{profile.shopName}</p>
          <p className="caption-2 text-slate-600">
            {profile.trade} · <span className="font-mono text-slate-700">{profile.upiId}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={onEditProfile}
          className="button-sm inline-flex min-h-11 items-center rounded-lg px-3 py-2 text-emerald-700 transition-colors duration-300 ease-weighted hover:bg-emerald-50 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
        >
          Edit shop
        </button>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3 sm:gap-4">
        <div className="rounded-lg bg-slate-50 p-3">
          <p className="caption-4 text-slate-600">Today earnings</p>
          <p className="heading-5 font-mono tabular-nums mt-1 text-slate-900">
            {formatINR(todayEarnings)}
          </p>
        </div>

        <div className="rounded-lg bg-emerald-50 p-3">
          <p className="caption-4 text-emerald-800">Paid bills</p>
          <p className="heading-5 font-mono tabular-nums mt-1 text-emerald-800">
            {paidCount}
          </p>
        </div>

        <div className="rounded-lg bg-amber-50 p-3">
          <p className="caption-4 text-amber-900">Pending bills</p>
          <p className="heading-5 font-mono tabular-nums mt-1 text-amber-900">
            {pendingCount}
          </p>
        </div>
      </div>
    </section>
  );
}
