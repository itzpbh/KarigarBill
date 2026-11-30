import { Settings, Volume2, VolumeX } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface TopBarProps {
  isMuted: boolean;
  onToggleMute: () => void;
  onOpenSettings: () => void;
  onGoHome: () => void;
}

export function TopBar({
  isMuted,
  onToggleMute,
  onOpenSettings,
  onGoHome,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <button
          type="button"
          onClick={onGoHome}
          className="heading-6 whitespace-nowrap shrink-0 text-slate-900 transition-opacity duration-300 ease-weighted hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 rounded-lg px-1"
        >
          KarigarBill
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton />

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Unmute voice readback' : 'Mute voice readback'}
            title={isMuted ? 'Voice muted' : 'Voice active'}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors duration-300 ease-weighted hover:bg-slate-100 hover:text-slate-900 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
          >
            {isMuted ? (
              <VolumeX className="h-5 w-5 text-slate-500" aria-hidden="true" />
            ) : (
              <Volume2 className="h-5 w-5 text-emerald-700" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open profile and settings"
            className="button-sm inline-flex h-12 items-center gap-2 whitespace-nowrap shrink-0 rounded-xl border border-slate-200 bg-white px-3 sm:px-4 text-slate-900 transition-colors duration-300 ease-weighted hover:bg-slate-100 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
          >
            <Settings className="h-5 w-5 text-slate-700 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Profile</span>
          </button>
        </div>
      </div>
    </header>
  );
}
