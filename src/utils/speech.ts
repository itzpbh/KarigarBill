import type { BillItem, VoiceLanguage } from '../types';

export interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [altIndex: number]: {
        transcript: string;
      };
    };
  };
}

export interface SpeechRecognitionErrorEventLike {
  error: string;
}

export interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

export function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function buildBillReadbackText(
  customerName: string,
  items: BillItem[],
  totalAmount: number
): string {
  const itemSummary = items
    .map((item) =>
      item.amount ? `${item.description} ${item.amount} rupees` : item.description
    )
    .join(', ');

  return `Bill for ${customerName}. ${itemSummary}. Total ${totalAmount} rupees. Tap confirm to generate bill.`;
}

function pickBestVoice(language: VoiceLanguage): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const exact = voices.find((v) => v.lang.toLowerCase() === language.toLowerCase());
  if (exact) return exact;

  const indianEnglish = voices.find((v) => v.lang.toLowerCase() === 'en-in');
  if (indianEnglish) return indianEnglish;

  const prefix = language.split('-')[0].toLowerCase();
  const sameLang = voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
  if (sameLang) return sameLang;

  return voices.find((v) => v.lang.toLowerCase().startsWith('en')) || voices[0];
}

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export function speakText(
  text: string,
  language: VoiceLanguage,
  muted: boolean
): void {
  if (muted || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const voice = pickBestVoice(language);
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = 'en-IN';
    }
    utterance.rate = 0.96;
    utterance.pitch = 1.0;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Speech synthesis blocked or unavailable
  }
}

export function playPaymentChime(muted: boolean): void {
  if (muted || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes = [587.33, 880, 1174.66]; // D5 -> A5 -> D6 bright confirmation triad
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.09);

      gain.gain.setValueAtTime(0.001, now + idx * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.18, now + idx * 0.09 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.34);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.09);
      osc.stop(now + idx * 0.09 + 0.36);
    });

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 900);
  } catch {
    // AudioContext blocked
  }
}

export function announcePaymentReceived(
  totalAmount: number,
  customerName: string,
  language: VoiceLanguage,
  muted: boolean
): void {
  playPaymentChime(muted);
  if (muted) return;

  setTimeout(() => {
    speakText(
      `Payment of ${totalAmount} rupees received from ${customerName}.`,
      language,
      muted
    );
  }, 360);
}
