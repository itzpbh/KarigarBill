import type { Invoice, TechnicianProfile } from '../types';

const PROFILE_STORAGE_KEY = 'karigarbill_profile_v1';
const INVOICES_STORAGE_KEY = 'karigarbill_invoices_v1';
const COUNTER_STORAGE_KEY = 'karigarbill_counter_v1';

export const DEFAULT_PROFILE: TechnicianProfile = {
  shopName: 'Venkat Electricals',
  trade: 'Electrician',
  upiId: 'venkat.karigar@upi',
  language: 'en-IN',
  aiProvider: 'none',
  apiKey: '',
  setupCompleted: false,
};

function createSeedInvoices(): Invoice[] {
  const now = Date.now();
  const twoHoursAgo = new Date(now - 2 * 60 * 60 * 1000).toISOString();
  const fourHoursAgo = new Date(now - 4 * 60 * 60 * 1000).toISOString();
  const yesterday = new Date(now - 26 * 60 * 60 * 1000).toISOString();

  return [
    {
      id: 'inv-seed-1',
      invoiceNumber: 'KB 1039',
      customerName: 'Prakash Rao',
      customerPhone: '',
      items: [
        { id: 'item-s1-1', description: 'Ceiling fan capacitor replaced', amount: 240 },
        { id: 'item-s1-2', description: 'Inverter socket rewiring', amount: 480 },
      ],
      totalAmount: 720,
      status: 'paid',
      createdAt: twoHoursAgo,
      paidAt: new Date(now - 110 * 60 * 1000).toISOString(),
      rawTranscript: 'Prakash Rao, ceiling fan capacitor replaced 240, inverter socket rewiring 480, total 720',
      parsedBy: 'smart',
    },
    {
      id: 'inv-seed-2',
      invoiceNumber: 'KB 1038',
      customerName: 'Meena Reddy',
      customerPhone: '',
      items: [
        { id: 'item-s2-1', description: 'MCB trip box inspection and new 16A switch', amount: null },
      ],
      totalAmount: 380,
      status: 'pending',
      createdAt: fourHoursAgo,
      rawTranscript: 'Meena Reddy, MCB trip box inspection and new 16A switch, 380 rupees',
      parsedBy: 'smart',
    },
    {
      id: 'inv-seed-3',
      invoiceNumber: 'KB 1037',
      customerName: 'Arjun Sharma',
      customerPhone: '',
      items: [
        { id: 'item-s3-1', description: 'Geyser thermostat replacement', amount: 850 },
        { id: 'item-s3-2', description: 'Service visit charge', amount: 250 },
      ],
      totalAmount: 1100,
      status: 'paid',
      createdAt: yesterday,
      paidAt: yesterday,
      rawTranscript: 'Arjun Sharma, geyser thermostat replacement 850, service visit charge 250, total 1100',
      parsedBy: 'smart',
    },
  ];
}

export function loadProfile(): TechnicianProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw) as Partial<TechnicianProfile>;
    return {
      ...DEFAULT_PROFILE,
      ...parsed,
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

export function saveProfile(profile: TechnicianProfile): void {
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Storage quota or private mode
  }
}

export function loadInvoices(): Invoice[] {
  try {
    const raw = localStorage.getItem(INVOICES_STORAGE_KEY);
    if (!raw) {
      const seeds = createSeedInvoices();
      saveInvoices(seeds);
      return seeds;
    }
    const parsed = JSON.parse(raw) as Invoice[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return createSeedInvoices();
  }
}

export function saveInvoices(invoices: Invoice[]): void {
  try {
    localStorage.setItem(INVOICES_STORAGE_KEY, JSON.stringify(invoices));
  } catch {
    // Storage quota or private mode
  }
}

export function getNextInvoiceNumber(): string {
  try {
    const raw = localStorage.getItem(COUNTER_STORAGE_KEY);
    const current = raw ? parseInt(raw, 10) : 1039;
    const next = Number.isFinite(current) ? current + 1 : 1040;
    localStorage.setItem(COUNTER_STORAGE_KEY, String(next));
    return `KB ${next}`;
  } catch {
    return `KB ${1040 + Math.floor(Math.random() * 900)}`;
  }
}

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatBillTime(isoString: string): string {
  const date = new Date(isoString);
  const now = new Date();
  const isSameDay =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  const timePart = date.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

  if (isSameDay) {
    return `Today, ${timePart}`;
  }

  const datePart = date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
  return `${datePart}, ${timePart}`;
}

export function isToday(isoString: string): boolean {
  const date = new Date(isoString);
  const now = new Date();
  return (
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear()
  );
}
