import { Download, Share, X } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="button-sm inline-flex min-h-12 items-center gap-2 whitespace-nowrap shrink-0 rounded-xl bg-emerald-600 px-4 py-2 text-white transition-colors duration-300 ease-weighted hover:bg-emerald-700 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
      >
        <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Install app</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="button-sm inline-flex min-h-12 items-center gap-2 whitespace-nowrap shrink-0 rounded-xl border border-slate-300 bg-white px-4 py-2 text-slate-900 transition-colors duration-300 ease-weighted hover:bg-slate-50 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
        >
          <Share className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Install app</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
          >
            <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 shadow-xl">
              <div className="flex items-start justify-between gap-4">
                <h2 id="ios-install-title" className="heading-6 text-slate-900">
                  Install KarigarBill on iPhone
                </h2>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install instructions"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-600 transition-colors duration-300 ease-weighted hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <ol className="body-6 mt-4 space-y-3 text-slate-700">
                <li>1. Tap the Share icon at the bottom of Safari.</li>
                <li>2. Scroll down and choose Add to Home Screen.</li>
                <li>3. Tap Add to launch KarigarBill full screen offline.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="button-md mt-6 flex min-h-14 w-full items-center justify-center rounded-xl bg-slate-900 px-4 py-3 text-white transition-colors duration-300 ease-weighted hover:bg-slate-800 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
