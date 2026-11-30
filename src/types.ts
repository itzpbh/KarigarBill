export type Trade =
  | 'Electrician'
  | 'Plumber'
  | 'Mechanic'
  | 'Tailor'
  | 'Carpenter'
  | 'AC Technician';

export type VoiceLanguage = 'en-IN' | 'te-IN' | 'hi-IN' | 'ta-IN';

export type AIProvider = 'none' | 'gemini' | 'groq';

export interface TechnicianProfile {
  shopName: string;
  trade: Trade;
  upiId: string;
  language: VoiceLanguage;
  aiProvider: AIProvider;
  apiKey: string;
  setupCompleted: boolean;
}

export interface BillItem {
  id: string;
  description: string;
  amount: number | null;
}

export interface ParsedBillDraft {
  customerName: string;
  items: BillItem[];
  totalAmount: number;
  rawTranscript: string;
  parsedBy: 'smart' | 'gemini' | 'groq';
  notice?: string;
}

export type InvoiceStatus = 'paid' | 'pending';

export interface Invoice {
  id: string;
  invoiceNumber: string;
  customerName: string;
  customerPhone: string;
  items: BillItem[];
  totalAmount: number;
  status: InvoiceStatus;
  createdAt: string;
  paidAt?: string;
  rawTranscript?: string;
  parsedBy: 'smart' | 'gemini' | 'groq';
}

export const TRADES: Trade[] = [
  'Electrician',
  'Plumber',
  'Mechanic',
  'Tailor',
  'Carpenter',
  'AC Technician',
];

export const VOICE_LANGUAGES: Array<{
  code: VoiceLanguage;
  label: string;
  nativeLabel: string;
}> = [
  { code: 'en-IN', label: 'English (India)', nativeLabel: 'English' },
  { code: 'te-IN', label: 'Telugu', nativeLabel: 'తెలుగు' },
  { code: 'hi-IN', label: 'Hindi', nativeLabel: 'हिन्दी' },
  { code: 'ta-IN', label: 'Tamil', nativeLabel: 'தமிழ்' },
];

export const DEMO_PRESETS: Array<{
  id: string;
  label: string;
  transcript: string;
  tradeHint: string;
}> = [
  {
    id: 'preset-fan',
    label: 'Ramesh garu · ₹850',
    transcript: 'Ramesh garu, 2 fans fixed, 1 wire changed, 850 rupees',
    tradeHint: 'Electrical repair',
  },
  {
    id: 'preset-tap',
    label: 'Suresh · ₹450',
    transcript: 'Suresh, kitchen tap leak repair and new valve, ₹450',
    tradeHint: 'Plumbing visit',
  },
  {
    id: 'preset-bike',
    label: 'Anitha madam · ₹600',
    transcript: 'Anitha madam, bike oil change 350, brake pad 250, total 600',
    tradeHint: 'Two wheeler service',
  },
];
