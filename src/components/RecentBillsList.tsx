import { CheckCircle2, ChevronRight, Clock, FileText, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { Invoice } from '../types';
import { formatBillTime, formatINR } from '../utils/storage';

interface RecentBillsListProps {
  invoices: Invoice[];
  activeInvoiceId: string | null;
  onSelectInvoice: (invoice: Invoice) => void;
  onDeleteInvoice: (invoiceId: string) => void;
}

type FilterMode = 'all' | 'paid' | 'pending';

export function RecentBillsList({
  invoices,
  activeInvoiceId,
  onSelectInvoice,
  onDeleteInvoice,
}: RecentBillsListProps) {
  const [filter, setFilter] = useState<FilterMode>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = invoices.filter((inv) => {
    if (filter === 'all') return true;
    return inv.status === filter;
  });

  return (
    <section
      aria-label="Recent bills"
      className="min-w-0 overflow-hidden rounded-3xl border border-slate-200 bg-white p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="heading-6 text-slate-900">Recent bills</h2>

        <div
          className="inline-flex items-center gap-1 rounded-xl bg-slate-100 p-1"
          role="tablist"
          aria-label="Filter bills by status"
        >
          {(['all', 'paid', 'pending'] as FilterMode[]).map((tab) => {
            const active = filter === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab)}
                className={`button-xsm min-h-10 rounded-lg px-3 capitalize transition-colors duration-300 ease-weighted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-6 flex flex-col items-center rounded-2xl border border-slate-100 bg-slate-50 px-6 py-10 text-center">
          <FileText className="h-8 w-8 text-slate-400" aria-hidden="true" />
          <p className="title-3 mt-3 text-slate-900">
            {filter === 'all' ? 'No bills yet' : `No ${filter} bills`}
          </p>
          <p className="body-6 mt-1 text-slate-600">
            {filter === 'all'
              ? 'Tap the microphone or pick a sample bill to generate your first UPI receipt.'
              : 'Bills matching this status will appear here automatically.'}
          </p>
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-slate-100">
          {filtered.map((invoice) => {
            const isSelected = invoice.id === activeInvoiceId;
            const isPaid = invoice.status === 'paid';
            const itemsSummary = invoice.items
              .map((i) => i.description)
              .join(', ');
            const isConfirming = confirmDeleteId === invoice.id;

            return (
              <li key={invoice.id} className="min-w-0 py-2 first:pt-0 last:pb-0">
                <div
                  className={`flex min-w-0 items-center gap-1 rounded-2xl transition-colors duration-300 ease-weighted ${
                    isSelected ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectInvoice(invoice)}
                    className="flex min-h-16 min-w-0 flex-1 items-center justify-between gap-3 overflow-hidden rounded-2xl px-3 py-3 text-left active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                  >
                    <div className="min-w-0 flex-1 overflow-hidden">
                      <p className="title-3 truncate text-slate-900">
                        {invoice.customerName}
                      </p>
                      <p className="body-6 mt-0.5 truncate text-slate-600">
                        {itemsSummary}
                      </p>
                      <div className="caption-4 mt-1 flex flex-wrap items-center gap-1.5 text-slate-500">
                        <span className="font-mono whitespace-nowrap">{invoice.invoiceNumber}</span>
                        <span aria-hidden="true">·</span>
                        <span className="whitespace-nowrap">{formatBillTime(invoice.createdAt)}</span>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span className="title-2 font-mono tabular-nums whitespace-nowrap text-slate-900">
                        {formatINR(invoice.totalAmount)}
                      </span>
                      <span
                        className={`caption-3 inline-flex items-center gap-1 whitespace-nowrap ${
                          isPaid ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {isPaid ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        ) : (
                          <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        )}
                        <span>{isPaid ? 'Paid' : 'Pending'}</span>
                      </span>
                    </div>

                    <ChevronRight
                      className="h-5 w-5 shrink-0 text-slate-400"
                      aria-hidden="true"
                    />
                  </button>

                  {isConfirming ? (
                    <div className="flex shrink-0 items-center gap-1 pr-2">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteInvoice(invoice.id);
                          setConfirmDeleteId(null);
                        }}
                        className="button-xsm min-h-11 rounded-lg bg-red-600 px-3 text-white hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="button-xsm min-h-11 rounded-lg border border-slate-200 bg-white px-2 text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-600"
                      >
                        Keep
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(invoice.id)}
                      aria-label={`Delete bill for ${invoice.customerName}`}
                      className="mr-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-400 transition-colors duration-300 ease-weighted hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
