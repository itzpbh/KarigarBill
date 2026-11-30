import { AlertCircle, ArrowRight, Mic, Square } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { DEMO_PRESETS, VOICE_LANGUAGES, type VoiceLanguage } from '../types';
import {
  getSpeechRecognitionConstructor,
  type SpeechRecognitionInstance,
} from '../utils/speech';

interface VoiceCaptureCardProps {
  language: VoiceLanguage;
  isParsing: boolean;
  onTranscriptReady: (transcript: string) => void;
  onChangeLanguage: (lang: VoiceLanguage) => void;
}

export function VoiceCaptureCard({
  language,
  isParsing,
  onTranscriptReady,
  onChangeLanguage,
}: VoiceCaptureCardProps) {
  const [isListening, setIsListening] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [manualText, setManualText] = useState('');
  const [micError, setMicError] = useState<string | null>(null);
  const [isSupported, setIsSupported] = useState(true);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const latestTranscriptRef = useRef('');

  useEffect(() => {
    const SpeechRec = getSpeechRecognitionConstructor();
    setIsSupported(Boolean(SpeechRec));

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore cleanup error
        }
      }
    };
  }, []);

  const stopListening = (triggerParse: boolean) => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
    }
    setIsListening(false);
    const captured = latestTranscriptRef.current.trim();
    if (triggerParse && captured) {
      onTranscriptReady(captured);
    }
  };

  const startListening = () => {
    setMicError(null);
    const SpeechRec = getSpeechRecognitionConstructor();
    if (!SpeechRec) {
      setIsSupported(false);
      setMicError(
        'Voice capture is not available in this browser. Tap a quick sample bill below or type the bill.'
      );
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.lang = language;
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      latestTranscriptRef.current = '';
      setLiveTranscript('');

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event) => {
        let combined = '';
        for (let i = 0; i < event.results.length; i += 1) {
          combined += event.results[i][0].transcript;
        }
        const cleaned = combined.trim();
        latestTranscriptRef.current = cleaned;
        setLiveTranscript(cleaned);
      };

      recognition.onerror = (event) => {
        setIsListening(false);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setMicError(
            'Microphone access is blocked. Allow microphone permission in browser settings, or tap a sample bill below.'
          );
        } else if (event.error === 'no-speech') {
          setMicError('No speech was heard. Tap the mic and speak clearly near the phone.');
        } else if (event.error === 'audio-capture') {
          setMicError('No microphone was found on this device. Use a sample bill or type below.');
        } else {
          setMicError('Could not capture voice right now. Try again or tap a sample bill below.');
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        const finalSpeech = latestTranscriptRef.current.trim();
        if (finalSpeech) {
          onTranscriptReady(finalSpeech);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsListening(false);
      setMicError('Microphone could not start. Tap any sample bill below to test.');
    }
  };

  const handleMicPress = () => {
    if (isParsing) return;
    if (isListening) {
      stopListening(false);
    } else {
      startListening();
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = manualText.trim();
    if (!text || isParsing) return;
    onTranscriptReady(text);
    setManualText('');
  };

  return (
    <section
      aria-label="Voice billing capture"
      className="rounded-3xl border border-slate-200 bg-white p-6"
    >
      {/* Language quick selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="heading-5 hero-heading-ink max-w-[680px]">
            Speak your bill and get paid via UPI
          </h1>
          <p className="body-6 mt-1 text-slate-600">
            Say customer name, work done, and total rupees in English, Telugu, Hindi, or Tamil.
          </p>
        </div>
      </div>

      <div
        className="mt-4 grid grid-cols-4 gap-2 rounded-xl bg-slate-100 p-1"
        role="group"
        aria-label="Voice language"
      >
        {VOICE_LANGUAGES.map((lang) => {
          const active = language === lang.code;
          return (
            <button
              key={lang.code}
              type="button"
              onClick={() => onChangeLanguage(lang.code)}
              className={`button-xsm min-h-11 rounded-lg px-2 py-2 whitespace-nowrap transition-colors duration-300 ease-weighted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                active
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {lang.nativeLabel}
            </button>
          );
        })}
      </div>

      {/* Central Hero Microphone Trigger */}
      <div className="mt-8 flex flex-col items-center text-center">
        <div className="relative flex items-center justify-center">
          {isListening && (
            <>
              <span
                aria-hidden="true"
                className="animate-voice-ripple pointer-events-none absolute inset-0 rounded-full bg-amber-400"
              />
              <span
                aria-hidden="true"
                className="animate-voice-ripple-delayed pointer-events-none absolute inset-0 rounded-full bg-amber-300"
              />
            </>
          )}

          <button
            type="button"
            onClick={handleMicPress}
            disabled={isParsing}
            aria-label={isListening ? 'Stop listening' : 'Tap and speak bill'}
            className={`relative z-10 flex h-32 w-32 flex-col items-center justify-center rounded-full text-white transition-transform duration-300 ease-weighted active:scale-[0.96] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-offset-4 disabled:opacity-60 ${
              isListening
                ? 'bg-amber-600 hover:bg-amber-700 focus-visible:ring-amber-500 shadow-lg'
                : 'bg-emerald-600 hover:bg-emerald-700 focus-visible:ring-emerald-600 shadow-lg'
            }`}
          >
            {isListening ? (
              <Square className="h-10 w-10 fill-white" aria-hidden="true" />
            ) : (
              <Mic className="h-12 w-12" aria-hidden="true" />
            )}
          </button>
        </div>

        <p className="title-1 mt-6 text-slate-900">
          {isParsing
            ? 'Preparing your bill...'
            : isListening
              ? 'Listening now... Tap to finish'
              : 'Tap & Speak Bill'}
        </p>

        {/* Real-time live transcript display */}
        <div
          aria-live="polite"
          className={`mt-4 w-full rounded-2xl border p-4 text-left transition-colors duration-300 ease-weighted ${
            isListening
              ? 'border-amber-300 bg-amber-50'
              : 'border-slate-200 bg-slate-50'
          }`}
        >
          <p className="caption-4 text-slate-500">
            {isListening ? 'Live voice transcript' : 'Example voice prompt'}
          </p>
          <p className="body-2 mt-1 min-h-6 text-slate-900">
            {liveTranscript ||
              'Ramesh garu, 2 fans fixed, 1 wire changed, 850 rupees'}
          </p>
        </div>

        {/* Microphone permission or unsupported fallback alert */}
        {(micError || !isSupported) && (
          <div
            role="alert"
            className="mt-4 flex w-full items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-left"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" aria-hidden="true" />
            <p className="body-5 text-amber-950">
              {micError ||
                'This browser does not support Web Speech voice input. Tap a sample bill below or type a quick note.'}
            </p>
          </div>
        )}
      </div>

      {/* One-Tap Demo Presets */}
      <div className="mt-8">
        <div className="flex items-center justify-between gap-2">
          <h2 className="title-3 text-slate-900">One tap voice samples</h2>
          <span className="caption-4 text-slate-500">Test without mic</span>
        </div>

        <div className="mt-3 flex flex-col gap-3">
          {DEMO_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              disabled={isParsing}
              onClick={() => onTranscriptReady(preset.transcript)}
              className="group flex min-h-14 w-full items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left transition-colors duration-300 ease-weighted hover:border-emerald-500 hover:bg-emerald-50/40 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:opacity-60"
            >
              <div className="min-w-0 flex-1">
                <p className="body-4 text-slate-900">
                  &ldquo;{preset.transcript}&rdquo;
                </p>
                <p className="caption-4 mt-1 text-slate-500">
                  {preset.tradeHint} · {preset.label}
                </p>
              </div>
              <ArrowRight
                className="h-5 w-5 shrink-0 text-slate-400 transition-transform duration-300 ease-weighted group-hover:translate-x-0.5 group-hover:text-emerald-700"
                aria-hidden="true"
              />
            </button>
          ))}
        </div>
      </div>

      {/* Quick Type Fallback for noisy workshops */}
      <form onSubmit={handleManualSubmit} className="mt-6 border-t border-slate-100 pt-6">
        <label htmlFor="quick-bill-input" className="title-4 block text-slate-700">
          Noisy workshop? Type a quick line instead
        </label>
        <div className="mt-2 flex flex-col sm:flex-row gap-2">
          <input
            id="quick-bill-input"
            type="text"
            value={manualText}
            onChange={(e) => setManualText(e.target.value)}
            placeholder="Kiran sir, switch board repair, 350 rupees"
            className="body-3 min-h-14 flex-1 rounded-xl border border-slate-300 bg-white px-4 text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          />
          <button
            type="submit"
            disabled={!manualText.trim() || isParsing}
            className="button-md inline-flex min-h-14 items-center justify-center whitespace-nowrap shrink-0 rounded-xl bg-slate-900 px-6 text-white transition-colors duration-300 ease-weighted hover:bg-slate-800 active:scale-[0.98] disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
          >
            Parse bill
          </button>
        </div>
      </form>
    </section>
  );
}
